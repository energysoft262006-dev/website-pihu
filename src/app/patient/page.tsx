import React from "react";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { SetupNotice } from "@/components/SetupNotice";
import { PatientDashboardClient } from "@/components/PatientDashboardClient";
import type {
  Appointment,
  NotificationItem,
  Prescription,
} from "@/types/clinic";

export default async function PatientPage() {
  const ctx = await requireRole("patient");
  if (!ctx.configured) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10">
        <SetupNotice context="Patient Portal" />
      </div>
    );
  }

  const supabase = await createClient();
  if (!supabase) return null;

  const patientId = ctx.patient?.id;

  const [{ data: appointments }, { data: prescriptions }, { data: notifications }] =
    patientId
      ? await Promise.all([
          supabase
            .from("appointments")
            .select(
              "*, doctors(id, full_name, specialty, room_number, timings, contact_phone)"
            )
            .eq("patient_id", patientId)
            .order("appointment_date", { ascending: false }),
          supabase
            .from("prescriptions")
            .select("*, doctors(full_name, specialty), prescription_items(*)")
            .eq("patient_id", patientId)
            .order("prescription_date", { ascending: false }),
          supabase
            .from("notifications")
            .select("*")
            .or(`patient_id.eq.${patientId},user_id.eq.${ctx.userId}`)
            .order("created_at", { ascending: false }),
        ])
      : [{ data: [] }, { data: [] }, { data: [] }];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <PatientDashboardClient
        patient={ctx.patient}
        userEmail={ctx.email}
        appointments={(appointments as Appointment[]) ?? []}
        prescriptions={(prescriptions as Prescription[]) ?? []}
        initialNotifications={(notifications as NotificationItem[]) ?? []}
      />
    </div>
  );
}
