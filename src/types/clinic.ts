export type UserRole = "receptionist" | "patient";

export type AppointmentStatus =
  | "Scheduled"
  | "Waiting"
  | "In Consultation"
  | "Completed"
  | "Cancelled";

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  phone: string | null;
  created_at: string;
  updated_at: string;
}

export interface Doctor {
  id: string;
  full_name: string;
  specialty: string;
  qualification: string;
  timings: string;
  available_days: string[];
  room_number: string;
  contact_phone: string;
  contact_email: string | null;
  consultation_fee: number;
  is_available: boolean;
  next_available_slot: string;
  bio: string | null;
}

export interface Patient {
  id: string;
  patient_code: string;
  user_id: string | null;
  full_name: string;
  date_of_birth: string | null;
  gender: string | null;
  contact_number: string;
  email: string | null;
  address: string | null;
  blood_group: string | null;
  emergency_contact: string | null;
  allergies: string | null;
  assigned_doctor_id: string | null;
  created_at: string;
  updated_at: string;
  doctors?: Pick<
    Doctor,
    "id" | "full_name" | "specialty" | "timings" | "room_number" | "contact_phone"
  > | null;
}

export interface Appointment {
  id: string;
  patient_id: string;
  doctor_id: string;
  appointment_date: string;
  appointment_time: string;
  status: AppointmentStatus;
  reason: string | null;
  notes: string | null;
  created_at: string;
  patients?: Pick<Patient, "id" | "patient_code" | "full_name" | "contact_number"> | null;
  doctors?: Pick<
    Doctor,
    "id" | "full_name" | "specialty" | "room_number" | "timings" | "contact_phone"
  > | null;
}

export interface MedicalRecord {
  id: string;
  patient_id: string;
  doctor_id: string | null;
  visit_date: string;
  chief_complaint: string;
  vitals_bp: string | null;
  vitals_temp: string | null;
  vitals_pulse: string | null;
  clinical_notes: string | null;
  doctors?: Pick<Doctor, "full_name" | "specialty"> | null;
}

export interface PrescriptionItem {
  id: string;
  prescription_id: string;
  medicine_name: string;
  dosage: string;
  timing: string;
  duration: string | null;
  instructions: string | null;
}

export interface Prescription {
  id: string;
  patient_id: string;
  doctor_id: string | null;
  appointment_id: string | null;
  prescription_date: string;
  diagnosis_summary: string | null;
  instructions: string | null;
  document_path: string | null;
  document_name: string | null;
  created_at: string;
  doctors?: Pick<Doctor, "full_name" | "specialty"> | null;
  patients?: Pick<Patient, "id" | "patient_code" | "full_name"> | null;
  prescription_items?: PrescriptionItem[];
}

export interface NotificationItem {
  id: string;
  user_id: string | null;
  patient_id: string | null;
  title: string;
  message: string;
  type: "appointment" | "prescription" | "reminder" | "system";
  is_read: boolean;
  created_at: string;
}

export interface ClinicSettings {
  id: string;
  clinic_name: string;
  tagline: string;
  timings: string;
  address: string;
  phone: string;
  email: string;
  consultation_fee_default: number;
  services: string[];
  emergency_note: string;
}
