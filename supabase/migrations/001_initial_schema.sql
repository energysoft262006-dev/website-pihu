-- ClinicCare: Digital Clinic Operations & Communication
-- Migration 001: Core Relational Schema, Indexes, Triggers & Private Storage Bucket

create extension if not exists "pgcrypto";

-- Shared updated_at trigger function
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 1. Profiles (extends auth.users with role-based access)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null default '',
  role text not null check (role in ('receptionist', 'patient')) default 'patient',
  phone text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Automatically create a profile row when a new user registers via Supabase Auth
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  requested_role text;
begin
  requested_role := coalesce(new.raw_user_meta_data->>'role', 'patient');
  if requested_role not in ('receptionist', 'patient') then
    requested_role := 'patient';
  end if;

  insert into public.profiles (id, email, full_name, role, phone)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data->>'full_name', split_part(coalesce(new.email, 'User'), '@', 1)),
    requested_role,
    new.raw_user_meta_data->>'phone'
  )
  on conflict (id) do update
    set email = excluded.email,
        full_name = case when excluded.full_name <> '' then excluded.full_name else public.profiles.full_name end;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 2. Doctors Directory
create table if not exists public.doctors (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  specialty text not null,
  qualification text not null,
  timings text not null,
  available_days text[] not null default array['Mon','Tue','Wed','Thu','Fri'],
  room_number text not null,
  contact_phone text not null,
  contact_email text,
  consultation_fee numeric(10,2) not null default 500.00,
  is_available boolean not null default true,
  next_available_slot text not null default 'Today, 10:30 AM',
  bio text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_doctors_specialty on public.doctors(specialty);
create trigger trg_doctors_updated_at
  before update on public.doctors
  for each row execute function public.set_updated_at();

-- 3. Patients
create table if not exists public.patients (
  id uuid primary key default gen_random_uuid(),
  patient_code text unique not null,
  user_id uuid unique references auth.users(id) on delete set null,
  full_name text not null,
  date_of_birth date,
  gender text check (gender in ('Male', 'Female', 'Other', 'Prefer not to say')),
  contact_number text not null,
  email text,
  address text,
  blood_group text,
  emergency_contact text,
  allergies text,
  assigned_doctor_id uuid references public.doctors(id) on delete set null,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_patients_name on public.patients(full_name);
create index if not exists idx_patients_code on public.patients(patient_code);
create index if not exists idx_patients_contact on public.patients(contact_number);
create index if not exists idx_patients_user_id on public.patients(user_id);

create trigger trg_patients_updated_at
  before update on public.patients
  for each row execute function public.set_updated_at();

-- 4. Appointments
create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients(id) on delete cascade,
  doctor_id uuid not null references public.doctors(id) on delete restrict,
  appointment_date date not null,
  appointment_time text not null,
  status text not null check (status in ('Scheduled', 'Waiting', 'In Consultation', 'Completed', 'Cancelled')) default 'Scheduled',
  reason text,
  notes text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Prevent double-booking the same doctor at the same date & time (unless cancelled)
create unique index if not exists idx_appointments_no_conflict
  on public.appointments(doctor_id, appointment_date, appointment_time)
  where status <> 'Cancelled';

create index if not exists idx_appointments_patient on public.appointments(patient_id);
create index if not exists idx_appointments_date on public.appointments(appointment_date);
create index if not exists idx_appointments_status on public.appointments(status);

create trigger trg_appointments_updated_at
  before update on public.appointments
  for each row execute function public.set_updated_at();

-- 5. Patient Medical Records
create table if not exists public.patient_medical_records (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients(id) on delete cascade,
  doctor_id uuid references public.doctors(id) on delete set null,
  visit_date date not null default current_date,
  chief_complaint text not null,
  vitals_bp text,
  vitals_temp text,
  vitals_pulse text,
  clinical_notes text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_medical_records_patient on public.patient_medical_records(patient_id);
create trigger trg_medical_records_updated_at
  before update on public.patient_medical_records
  for each row execute function public.set_updated_at();

-- 6. Prescriptions
create table if not exists public.prescriptions (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients(id) on delete cascade,
  doctor_id uuid references public.doctors(id) on delete set null,
  appointment_id uuid references public.appointments(id) on delete set null,
  prescription_date date not null default current_date,
  diagnosis_summary text,
  instructions text,
  document_path text,
  document_name text,
  uploaded_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_prescriptions_patient on public.prescriptions(patient_id);
create trigger trg_prescriptions_updated_at
  before update on public.prescriptions
  for each row execute function public.set_updated_at();

-- 7. Prescription Items (individual medicines)
create table if not exists public.prescription_items (
  id uuid primary key default gen_random_uuid(),
  prescription_id uuid not null references public.prescriptions(id) on delete cascade,
  medicine_name text not null,
  dosage text not null,
  timing text not null,
  duration text,
  instructions text,
  created_at timestamptz not null default now()
);

create index if not exists idx_prescription_items_rx on public.prescription_items(prescription_id);

-- 8. Notifications
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  patient_id uuid references public.patients(id) on delete cascade,
  title text not null,
  message text not null,
  type text not null check (type in ('appointment', 'prescription', 'reminder', 'system')) default 'appointment',
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_user on public.notifications(user_id, is_read);
create index if not exists idx_notifications_patient on public.notifications(patient_id, is_read);

-- 9. Clinic Settings (public clinic metadata)
create table if not exists public.clinic_settings (
  id uuid primary key default gen_random_uuid(),
  clinic_name text not null default 'ClinicCare Medical Centre',
  tagline text not null default 'Digitising Clinic Operations & Communication',
  timings text not null default 'Mon - Sat: 8:30 AM - 8:00 PM | Sun: 9:30 AM - 1:30 PM',
  address text not null default '24 Health Avenue, Sector 14, Knowledge Park',
  phone text not null default '+91 98100 24500',
  email text not null default 'care@cliniccare.example',
  consultation_fee_default numeric(10,2) not null default 500.00,
  services text[] not null default array[
    'General Consultation',
    'Pediatrics & Child Care',
    'Cardiology Screening',
    'Dermatology & Skin Care',
    'Orthopedic Consultation',
    'Digital Prescriptions & Lab Coordination'
  ],
  emergency_note text not null default 'For life-threatening emergencies, please call local emergency services (112 / 108) or visit the nearest hospital ER.',
  updated_at timestamptz not null default now()
);

-- Private Storage Bucket for Prescription Documents (PDFs / Images)
insert into storage.buckets (id, name, public)
values ('prescriptions', 'prescriptions', false)
on conflict (id) do update set public = false;
