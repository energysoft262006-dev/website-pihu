-- ClinicCare: Migration 002 - Row Level Security (RLS) Policies
-- Ensures strict role-based isolation:
--   * Receptionists can manage clinic operations.
--   * Patients can ONLY access their own records, appointments, prescriptions, and notifications.
--   * Unauthenticated users cannot access private patient data.
--   * Prescription files in Storage are private (never public).

create or replace function public.is_receptionist()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'receptionist'
  );
$$;

create or replace function public.current_patient_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select id
  from public.patients
  where user_id = auth.uid()
  limit 1;
$$;

-- Enable RLS on all tables
alter table public.profiles enable row level security;
alter table public.doctors enable row level security;
alter table public.patients enable row level security;
alter table public.appointments enable row level security;
alter table public.patient_medical_records enable row level security;
alter table public.prescriptions enable row level security;
alter table public.prescription_items enable row level security;
alter table public.notifications enable row level security;
alter table public.clinic_settings enable row level security;

-- 1. Profiles
create policy "Users can view own profile or receptionist views all"
  on public.profiles for select
  using (auth.uid() = id or public.is_receptionist());

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- 2. Doctors (publicly viewable directory for clinic discovery, receptionist manages)
create policy "Anyone can view doctors directory"
  on public.doctors for select
  using (true);

create policy "Receptionists can manage doctors"
  on public.doctors for all
  using (public.is_receptionist())
  with check (public.is_receptionist());

-- 3. Clinic Settings (publicly viewable clinic info, receptionist manages)
create policy "Anyone can view clinic settings"
  on public.clinic_settings for select
  using (true);

create policy "Receptionists can manage clinic settings"
  on public.clinic_settings for all
  using (public.is_receptionist())
  with check (public.is_receptionist());

-- 4. Patients (strictly isolated)
create policy "Patients view own record; receptionists view all"
  on public.patients for select
  using (user_id = auth.uid() or public.is_receptionist());

create policy "Receptionists can insert patients"
  on public.patients for insert
  with check (public.is_receptionist() or user_id = auth.uid());

create policy "Receptionists can update patients; patients update own contact"
  on public.patients for update
  using (public.is_receptionist() or user_id = auth.uid())
  with check (public.is_receptionist() or user_id = auth.uid());

create policy "Receptionists can delete patients"
  on public.patients for delete
  using (public.is_receptionist());

-- 5. Appointments
create policy "Patients view own appointments; receptionists view all"
  on public.appointments for select
  using (
    public.is_receptionist()
    or patient_id = public.current_patient_id()
  );

create policy "Receptionists manage all appointments"
  on public.appointments for all
  using (public.is_receptionist())
  with check (public.is_receptionist());

-- 6. Patient Medical Records
create policy "Patients view own medical records; receptionists view all"
  on public.patient_medical_records for select
  using (
    public.is_receptionist()
    or patient_id = public.current_patient_id()
  );

create policy "Receptionists manage medical records"
  on public.patient_medical_records for all
  using (public.is_receptionist())
  with check (public.is_receptionist());

-- 7. Prescriptions
create policy "Patients view own prescriptions; receptionists view all"
  on public.prescriptions for select
  using (
    public.is_receptionist()
    or patient_id = public.current_patient_id()
  );

create policy "Receptionists manage prescriptions"
  on public.prescriptions for all
  using (public.is_receptionist())
  with check (public.is_receptionist());

-- 8. Prescription Items
create policy "Patients view own prescription items; receptionists view all"
  on public.prescription_items for select
  using (
    public.is_receptionist()
    or exists (
      select 1
      from public.prescriptions rx
      where rx.id = prescription_items.prescription_id
        and rx.patient_id = public.current_patient_id()
    )
  );

create policy "Receptionists manage prescription items"
  on public.prescription_items for all
  using (public.is_receptionist())
  with check (public.is_receptionist());

-- 9. Notifications
create policy "Users view own notifications; receptionists view all"
  on public.notifications for select
  using (
    public.is_receptionist()
    or user_id = auth.uid()
    or patient_id = public.current_patient_id()
  );

create policy "Users mark own notifications read; receptionists manage all"
  on public.notifications for update
  using (
    public.is_receptionist()
    or user_id = auth.uid()
    or patient_id = public.current_patient_id()
  )
  with check (
    public.is_receptionist()
    or user_id = auth.uid()
    or patient_id = public.current_patient_id()
  );

create policy "Receptionists insert notifications"
  on public.notifications for insert
  with check (public.is_receptionist());

-- 10. Storage Policies for Private 'prescriptions' Bucket
create policy "Receptionists upload prescription files"
  on storage.objects for insert
  with check (
    bucket_id = 'prescriptions'
    and public.is_receptionist()
  );

create policy "Receptionists and owning patients read prescription files"
  on storage.objects for select
  using (
    bucket_id = 'prescriptions'
    and (
      public.is_receptionist()
      or exists (
        select 1
        from public.prescriptions rx
        where rx.document_path = storage.objects.name
          and rx.patient_id = public.current_patient_id()
      )
    )
  );

create policy "Receptionists delete prescription files"
  on storage.objects for delete
  using (
    bucket_id = 'prescriptions'
    and public.is_receptionist()
  );
