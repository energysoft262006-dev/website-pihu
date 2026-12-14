"use client";

import React, { useMemo, useState } from "react";
import {
  AlertCircle,
  Bell,
  CalendarCheck2,
  Check,
  Clock,
  ExternalLink,
  FileText,
  MapPin,
  Phone,
  Pill,
  Stethoscope,
  UserCheck,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatDisplayDate, statusBadgeTone } from "@/lib/utils";
import { Badge, Button, Card } from "@/components/ui/primitives";
import type {
  Appointment,
  NotificationItem,
  Patient,
  Prescription,
} from "@/types/clinic";

interface Props {
  patient: Patient | null;
  userEmail: string | null;
  appointments: Appointment[];
  prescriptions: Prescription[];
  initialNotifications: NotificationItem[];
}

export function PatientDashboardClient({
  patient,
  userEmail,
  appointments,
  prescriptions,
  initialNotifications,
}: Props) {
  const [notifications, setNotifications] =
    useState<NotificationItem[]>(initialNotifications);
  const [error, setError] = useState<string | null>(null);

  const nextAppointment = useMemo(() => {
    const active = appointments.filter(
      (a) => a.status !== "Cancelled" && a.status !== "Completed"
    );
    return active[0] ?? appointments[0] ?? null;
  }, [appointments]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.is_read).length,
    [notifications]
  );

  const allMedicines = useMemo(() => {
    return prescriptions.flatMap((rx) =>
      (rx.prescription_items ?? []).map((item) => ({
        ...item,
        prescriptionDate: rx.prescription_date,
        doctorName: rx.doctors?.full_name ?? "Clinic Doctor",
      }))
    );
  }, [prescriptions]);

  async function markRead(id: string) {
    try {
      const supabase = createClient();
      const { error: err } = await supabase
        .from("notifications")
        .update({ is_read: true })
        .eq("id", id);
      if (err) throw new Error(err.message);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not update notification.");
    }
  }

  async function openSecureDocument(rxId: string) {
    setError(null);
    try {
      const res = await fetch(`/api/prescriptions/${rxId}/document`);
      const json = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !json.url) {
        throw new Error(json.error || "Unable to open prescription document.");
      }
      window.open(json.url, "_blank", "noopener,noreferrer");
    } catch (e) {
      setError(e instanceof Error ? e.message : "File access failed.");
    }
  }

  return (
    <div className="space-y-6">
      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* A. Welcome Section */}
      <Card className="bg-[#0B1F3A] p-6 text-white sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-[#5EEAD4]">
              <UserCheck className="h-3.5 w-3.5" />
              <span>Patient ID: {patient?.patient_code ?? "Pending Profile"}</span>
            </div>
            <h1 className="text-2xl font-bold sm:text-3xl">
              Welcome, {patient?.full_name ?? userEmail ?? "Patient"}
            </h1>
            <p className="text-sm text-slate-300">
              Contact: {patient?.contact_number ?? "—"} • Blood Group:{" "}
              {patient?.blood_group ?? "Not recorded"} • Allergies:{" "}
              {patient?.allergies ?? "None recorded"}
            </p>
          </div>
          <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3 text-xs">
            <p className="text-slate-300">Unread Notifications</p>
            <p className="text-2xl font-bold text-[#5EEAD4]">{unreadCount}</p>
          </div>
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* B. Next Appointment */}
        <Card className="lg:col-span-6 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-bold text-[#0B1F3A]">
              <CalendarCheck2 className="h-4 w-4 text-[#0E5FD8]" />
              <span>Next Appointment</span>
            </h2>
            {nextAppointment && (
              <Badge className={statusBadgeTone(nextAppointment.status)}>
                {nextAppointment.status}
              </Badge>
            )}
          </div>
          {nextAppointment ? (
            <div className="space-y-2 rounded-xl bg-slate-50 p-4 text-sm">
              <p className="font-bold text-[#0B1F3A]">
                {formatDisplayDate(nextAppointment.appointment_date)} at{" "}
                {nextAppointment.appointment_time}
              </p>
              <p className="text-slate-700">
                Doctor:{" "}
                <strong>
                  {nextAppointment.doctors?.full_name ?? "Assigned Doctor"}
                </strong>{" "}
                ({nextAppointment.doctors?.specialty})
              </p>
              <p className="text-xs text-slate-500">
                Room: {nextAppointment.doctors?.room_number ?? "Reception"}
                {nextAppointment.reason
                  ? ` • Reason: ${nextAppointment.reason}`
                  : ""}
              </p>
            </div>
          ) : (
            <p className="text-sm text-slate-500">
              No appointments scheduled yet. Contact the reception desk to book a
              slot.
            </p>
          )}
        </Card>

        {/* C. Assigned Doctor Information */}
        <Card className="lg:col-span-6 p-6 space-y-4">
          <h2 className="flex items-center gap-2 text-base font-bold text-[#0B1F3A]">
            <Stethoscope className="h-4 w-4 text-[#0D9488]" />
            <span>Assigned Doctor Information</span>
          </h2>
          {patient?.doctors || nextAppointment?.doctors ? (
            (() => {
              const doc = patient?.doctors ?? nextAppointment?.doctors;
              if (!doc) return null;
              return (
                <div className="space-y-2 rounded-xl bg-slate-50 p-4 text-sm">
                  <p className="font-bold text-[#0B1F3A]">{doc.full_name}</p>
                  <p className="text-xs font-semibold text-[#0E5FD8]">
                    {doc.specialty}
                  </p>
                  <div className="space-y-1 pt-1 text-xs text-slate-600">
                    <p className="flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-[#0D9488]" />
                      <span>{doc.timings}</span>
                    </p>
                    <p className="flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-[#0D9488]" />
                      <span>{doc.room_number}</span>
                    </p>
                    <p className="flex items-center gap-1.5">
                      <Phone className="h-3.5 w-3.5 text-[#0D9488]" />
                      <span>{doc.contact_phone}</span>
                    </p>
                  </div>
                </div>
              );
            })()
          ) : (
            <p className="text-sm text-slate-500">
              A doctor will appear here once assigned by the clinic receptionist.
            </p>
          )}
        </Card>
      </div>

      {/* D. Medicine List & F. Reminders */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7 p-6 space-y-4">
          <h2 className="flex items-center gap-2 text-base font-bold text-[#0B1F3A]">
            <Pill className="h-4 w-4 text-[#0E5FD8]" />
            <span>Recorded Medicine List &amp; Schedule</span>
          </h2>
          {allMedicines.length === 0 ? (
            <p className="text-sm text-slate-500">
              No medicines recorded on your account yet.
            </p>
          ) : (
            <div className="space-y-2.5">
              {allMedicines.map((m) => (
                <div
                  key={m.id}
                  className="flex flex-col justify-between gap-2 rounded-xl border border-slate-200 p-3.5 sm:flex-row sm:items-center"
                >
                  <div>
                    <p className="text-sm font-bold text-[#0B1F3A]">
                      {m.medicine_name}
                    </p>
                    <p className="text-xs text-slate-600">
                      Dosage: <strong>{m.dosage}</strong> • Timing:{" "}
                      <strong>{m.timing}</strong>
                      {m.duration ? ` • Duration: ${m.duration}` : ""}
                    </p>
                    {m.instructions && (
                      <p className="text-xs text-slate-500 mt-0.5">
                        Note: {m.instructions}
                      </p>
                    )}
                  </div>
                  <span className="text-[11px] font-medium text-slate-500 shrink-0">
                    {formatDisplayDate(m.prescriptionDate)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* F. Notifications & Reminders */}
        <Card className="lg:col-span-5 p-6 space-y-4">
          <h2 className="flex items-center gap-2 text-base font-bold text-[#0B1F3A]">
            <Bell className="h-4 w-4 text-[#0D9488]" />
            <span>Reminders &amp; Notifications</span>
          </h2>
          {notifications.length === 0 ? (
            <p className="text-sm text-slate-500">
              You have no notifications yet.
            </p>
          ) : (
            <div className="space-y-2.5">
              {notifications.map((n) => (
                <div
                  key={n.id}
                  className={`rounded-xl border p-3.5 text-xs space-y-1.5 ${
                    n.is_read
                      ? "border-slate-200 bg-white text-slate-600"
                      : "border-[#0E5FD8]/30 bg-blue-50/50 text-[#0B1F3A]"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-bold">{n.title}</p>
                    {!n.is_read && (
                      <button
                        onClick={() => markRead(n.id)}
                        className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-0.5 text-[11px] font-semibold text-[#0E5FD8] border border-blue-200 hover:bg-blue-50 cursor-pointer"
                      >
                        <Check className="h-3 w-3" />
                        <span>Mark read</span>
                      </button>
                    )}
                  </div>
                  <p>{n.message}</p>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* E. Prescription History */}
      <Card className="p-6 space-y-4">
        <h2 className="flex items-center gap-2 text-base font-bold text-[#0B1F3A]">
          <FileText className="h-4 w-4 text-[#0E5FD8]" />
          <span>Prescription History</span>
        </h2>
        {prescriptions.length === 0 ? (
          <p className="text-sm text-slate-500">
            No prescriptions uploaded for your account yet.
          </p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {prescriptions.map((rx) => (
              <div
                key={rx.id}
                className="rounded-xl border border-slate-200 p-4 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-[#0B1F3A]">
                      {formatDisplayDate(rx.prescription_date)}
                    </p>
                    <p className="text-xs text-slate-500">
                      Prescribed by {rx.doctors?.full_name ?? "Clinic Doctor"}
                    </p>
                  </div>
                  {rx.document_path && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => openSecureDocument(rx.id)}
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      <span>Download / View</span>
                    </Button>
                  )}
                </div>
                {rx.diagnosis_summary && (
                  <p className="text-xs text-slate-700">
                    Summary: {rx.diagnosis_summary}
                  </p>
                )}
                {rx.instructions && (
                  <p className="text-xs text-slate-600">
                    Instructions: {rx.instructions}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
