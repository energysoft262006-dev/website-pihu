import React from "react";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { SetupNotice } from "@/components/SetupNotice";
import { ReceptionistDashboardClient } from "@/components/ReceptionistDashboardClient";
import type {
  Appointment,
  Doctor,
  MedicalRecord,
  Patient,
  Prescription,
} from "@/types/clinic";

export default async function ReceptionistPage() {
  const ctx = await requireRole("receptionist");
  if (!ctx.configured) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10">
        <SetupNotice context="Receptionist Portal" />
      </div>
    );
  }

  const supabase = await createClient();
  if (!supabase) return null;

  const [
    { data: patients },
    { data: doctors },
    { data: appointments },
    { data: prescriptions },
    { data: medicalRecords },
  ] = await Promise.all([
    supabase
      .from("patients")
      .select("*, doctors(id, full_name, specialty, timings, room_number, contact_phone)")
      .order("created_at", { ascending: false }),
    supabase.from("doctors").select("*").order("full_name"),
    supabase
      .from("appointments")
      .select(
        "*, patients(id, patient_code, full_name, contact_number), doctors(id, full_name, specialty, room_number, timings, contact_phone)"
      )
      .order("appointment_date", { ascending: false }),
    supabase
      .from("prescriptions")
      .select(
        "*, doctors(full_name, specialty), patients(id, patient_code, full_name), prescription_items(*)"
      )
      .order("created_at", { ascending: false }),
    supabase
      .from("patient_medical_records")
      .select("*, doctors(full_name, specialty)")
      .order("visit_date", { ascending: false }),
  ]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <ReceptionistDashboardClient
        initialPatients={(patients as Patient[]) ?? []}
        initialDoctors={(doctors as Doctor[]) ?? []}
        initialAppointments={(appointments as Appointment[]) ?? []}
        initialPrescriptions={(prescriptions as Prescription[]) ?? []}
        initialMedicalRecords={(medicalRecords as MedicalRecord[]) ?? []}
      />
    </div>
  );
}
