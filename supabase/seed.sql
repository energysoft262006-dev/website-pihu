-- ClinicCare: Fictional Demonstration Seed Data
-- Safe for academic/college prototype demonstration. Contains NO real patient data.

-- Clinic Settings
insert into public.clinic_settings (
  id, clinic_name, tagline, timings, address, phone, email, consultation_fee_default, services, emergency_note
) values (
  '11111111-1111-1111-1111-111111111111',
  'ClinicCare Medical Centre',
  'Digitising Clinic Operations & Communication',
  'Mon - Sat: 8:30 AM - 8:00 PM | Sun: 9:30 AM - 1:30 PM',
  '24 Health Avenue, Sector 14, Knowledge Park',
  '+91 98100 24500',
  'care@cliniccare.example',
  500.00,
  array[
    'General Medicine & Preventive Health',
    'Pediatrics & Immunization',
    'Cardiology Consultation & ECG',
    'Dermatology & Skin Care',
    'Orthopedics & Joint Care',
    'Digital Prescriptions & Follow-up Tracking'
  ],
  'For urgent medical emergencies, please call 112 / 108 or go to the nearest hospital emergency department.'
) on conflict (id) do nothing;

-- Realistic Fictional Doctors Directory
insert into public.doctors (
  id, full_name, specialty, qualification, timings, available_days, room_number, contact_phone, contact_email, consultation_fee, is_available, next_available_slot, bio
) values
  (
    '22222222-2222-2222-2222-222222222201',
    'Dr. Ananya Sharma',
    'General Medicine',
    'MBBS, MD (Internal Medicine)',
    '9:00 AM - 1:30 PM, 5:00 PM - 7:30 PM',
    array['Mon','Tue','Wed','Thu','Fri','Sat'],
    'Room 101',
    '+91 98100 11001',
    'ananya.sharma@cliniccare.example',
    500.00,
    true,
    'Today, 11:00 AM',
    'Primary care physician focusing on acute fever, diabetes management, and preventive health checkups.'
  ),
  (
    '22222222-2222-2222-2222-222222222202',
    'Dr. Rohan Mehta',
    'Cardiology',
    'MBBS, MD, DM (Cardiology)',
    '10:00 AM - 2:00 PM',
    array['Mon','Wed','Fri','Sat'],
    'Room 104',
    '+91 98100 11002',
    'rohan.mehta@cliniccare.example',
    800.00,
    true,
    'Today, 12:30 PM',
    'Non-invasive cardiologist specializing in hypertension, lipid management, and ECG evaluation.'
  ),
  (
    '22222222-2222-2222-2222-222222222203',
    'Dr. Priya Nair',
    'Pediatrics',
    'MBBS, DCH, DNB (Pediatrics)',
    '9:30 AM - 1:00 PM, 4:30 PM - 7:00 PM',
    array['Mon','Tue','Thu','Fri','Sat'],
    'Room 102',
    '+91 98100 11003',
    'priya.nair@cliniccare.example',
    600.00,
    true,
    'Today, 04:30 PM',
    'Pediatrician experienced in childhood nutrition, growth monitoring, and routine vaccination schedules.'
  ),
  (
    '22222222-2222-2222-2222-222222222204',
    'Dr. Vikramaditya Rao',
    'Orthopedics',
    'MBBS, MS (Orthopedics)',
    '4:00 PM - 8:00 PM',
    array['Tue','Thu','Sat'],
    'Room 106',
    '+91 98100 11004',
    'vikram.rao@cliniccare.example',
    750.00,
    true,
    'Tomorrow, 04:00 PM',
    'Orthopedic specialist treating sports injuries, back pain, and joint mobility rehabilitation.'
  ),
  (
    '22222222-2222-2222-2222-222222222205',
    'Dr. Meera Kulkarni',
    'Dermatology',
    'MBBS, MD (Dermatology)',
    '11:00 AM - 3:00 PM',
    array['Mon','Tue','Wed','Fri'],
    'Room 105',
    '+91 98100 11005',
    'meera.kulkarni@cliniccare.example',
    650.00,
    false,
    'Thursday, 11:30 AM',
    'Clinical dermatologist specializing in eczema, allergies, and evidence-based skin care.'
  )
on conflict (id) do nothing;

-- Fictional Patients for Demonstration
insert into public.patients (
  id, patient_code, full_name, date_of_birth, gender, contact_number, email, address, blood_group, emergency_contact, allergies, assigned_doctor_id
) values
  (
    '33333333-3333-3333-3333-333333333301',
    'CC-1001',
    'Aarav Verma',
    '1998-04-16',
    'Male',
    '+91 98201 44001',
    'aarav.verma@example.com',
    '12 Rose Garden, Sector 11',
    'O+',
    '+91 98201 44099',
    'None known',
    '22222222-2222-2222-2222-222222222201'
  ),
  (
    '33333333-3333-3333-3333-333333333302',
    'CC-1002',
    'Sneha Iyer',
    '1992-09-22',
    'Female',
    '+91 98201 44002',
    'sneha.iyer@example.com',
    '48 Lakeview Residency, Block B',
    'A+',
    '+91 98201 44098',
    'Penicillin',
    '22222222-2222-2222-2222-222222222202'
  ),
  (
    '33333333-3333-3333-3333-333333333303',
    'CC-1003',
    'Kabir Malhotra',
    '2018-11-05',
    'Male',
    '+91 98201 44003',
    'kabir.family@example.com',
    '7 Maple Street, Green Park',
    'B+',
    '+91 98201 44097',
    'Dust sensitivity',
    '22222222-2222-2222-2222-222222222203'
  )
on conflict (id) do nothing;

-- Fictional Appointments (today & upcoming)
insert into public.appointments (
  id, patient_id, doctor_id, appointment_date, appointment_time, status, reason, notes
) values
  (
    '44444444-4444-4444-4444-444444444401',
    '33333333-3333-3333-3333-333333333301',
    '22222222-2222-2222-2222-222222222201',
    current_date,
    '10:00 AM',
    'Completed',
    'Seasonal viral checkup and blood pressure review',
    'Vitals stable. Advised hydration and follow-up in 5 days.'
  ),
  (
    '44444444-4444-4444-4444-444444444402',
    '33333333-3333-3333-3333-333333333302',
    '22222222-2222-2222-2222-222222222202',
    current_date,
    '11:30 AM',
    'Waiting',
    'Routine cardiac follow-up & ECG review',
    'Patient checked in at reception desk.'
  ),
  (
    '44444444-4444-4444-4444-444444444403',
    '33333333-3333-3333-3333-333333333303',
    '22222222-2222-2222-2222-222222222203',
    current_date + 1,
    '04:30 PM',
    'Scheduled',
    'Annual pediatric wellness check',
    'Bring immunization booklet.'
  )
on conflict (id) do nothing;

-- Fictional Medical Records
insert into public.patient_medical_records (
  id, patient_id, doctor_id, visit_date, chief_complaint, vitals_bp, vitals_temp, vitals_pulse, clinical_notes
) values
  (
    '55555555-5555-5555-5555-555555555501',
    '33333333-3333-3333-3333-333333333301',
    '22222222-2222-2222-2222-222222222201',
    current_date,
    'Mild fatigue and seasonal throat irritation',
    '118/76 mmHg',
    '98.8 F',
    '74 bpm',
    'General examination normal. Recommended rest and oral hydration.'
  )
on conflict (id) do nothing;

-- Fictional Prescriptions & Items
insert into public.prescriptions (
  id, patient_id, doctor_id, appointment_id, prescription_date, diagnosis_summary, instructions
) values
  (
    '66666666-6666-6666-6666-666666666601',
    '33333333-3333-3333-3333-333333333301',
    '22222222-2222-2222-2222-222222222201',
    '44444444-4444-4444-4444-444444444401',
    current_date,
    'Upper respiratory seasonal irritation (demonstration record)',
    'Take medicines after meals. Drink warm fluids and rest well.'
  )
on conflict (id) do nothing;

insert into public.prescription_items (
  id, prescription_id, medicine_name, dosage, timing, duration, instructions
) values
  (
    '77777777-7777-7777-7777-777777777701',
    '66666666-6666-6666-6666-666666666601',
    'Paracetamol 500mg (Demo)',
    '1 tablet',
    'Morning & Night (After food)',
    '3 days',
    'Only if fever or body ache persists'
  ),
  (
    '77777777-7777-7777-7777-777777777702',
    '66666666-6666-6666-6666-666666666601',
    'Vitamin C + Zinc Chewable (Demo)',
    '1 tablet',
    'Once daily (Afternoon)',
    '7 days',
    'Chew with water after lunch'
  )
on conflict (id) do nothing;
