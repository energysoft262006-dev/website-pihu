"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CalendarPlus,
  CheckCircle2,
  ClipboardList,
  Edit3,
  ExternalLink,
  FilePlus2,
  FileText,
  Loader2,
  Plus,
  Search,
  Stethoscope,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatDisplayDate, statusBadgeTone } from "@/lib/utils";
import {
  Badge,
  Button,
  Card,
  Input,
  Label,
  Select,
  Textarea,
} from "@/components/ui/primitives";
import type {
  Appointment,
  AppointmentStatus,
  Doctor,
  MedicalRecord,
  Patient,
  Prescription,
} from "@/types/clinic";

interface Props {
  initialPatients: Patient[];
  initialDoctors: Doctor[];
  initialAppointments: Appointment[];
  initialPrescriptions: Prescription[];
  initialMedicalRecords: MedicalRecord[];
}

type TabKey = "overview" | "patients" | "appointments" | "prescriptions";

interface MedicineDraft {
  medicine_name: string;
  dosage: string;
  timing: string;
  duration: string;
  instructions: string;
}

const STATUSES: AppointmentStatus[] = [
  "Scheduled",
  "Waiting",
  "In Consultation",
  "Completed",
  "Cancelled",
];

export function ReceptionistDashboardClient({
  initialPatients,
  initialDoctors,
  initialAppointments,
  initialPrescriptions,
  initialMedicalRecords,
}: Props) {
  const router = useRouter();
  const [tab, setTab] = useState<TabKey>("overview");
  const [patients, setPatients] = useState<Patient[]>(initialPatients);
  const [appointments, setAppointments] =
    useState<Appointment[]>(initialAppointments);
  const [prescriptions, setPrescriptions] =
    useState<Prescription[]>(initialPrescriptions);
  const [medicalRecords, setMedicalRecords] = useState<MedicalRecord[]>(
    initialMedicalRecords
  );

  const [banner, setBanner] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);
  const [busy, setBusy] = useState(false);

  // Patient search & profile drawer
  const [patientSearch, setPatientSearch] = useState("");
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [editingPatient, setEditingPatient] = useState<Patient | null>(null);

  // New / Edit Patient form
  const [pName, setPName] = useState("");
  const [pDob, setPDob] = useState("");
  const [pGender, setPGender] = useState("Prefer not to say");
  const [pPhone, setPPhone] = useState("");
  const [pEmail, setPEmail] = useState("");
  const [pAddress, setPAddress] = useState("");
  const [pBlood, setPBlood] = useState("");
  const [pAllergies, setPAllergies] = useState("");
  const [pDoctorId, setPDoctorId] = useState("");

  // Appointment filters & creation
  const [apptSearch, setApptSearch] = useState("");
  const [apptStatusFilter, setApptStatusFilter] = useState<string>("ALL");
  const [specialtyFilter, setSpecialtyFilter] = useState<string>("ALL");
  const [aPatientId, setAPatientId] = useState(initialPatients[0]?.id ?? "");
  const [aDoctorId, setADoctorId] = useState(initialDoctors[0]?.id ?? "");
  const [aDate, setADate] = useState(new Date().toISOString().slice(0, 10));
  const [aTime, setATime] = useState("10:30 AM");
  const [aReason, setAReason] = useState("");

  // Medical record quick-add inside profile modal
  const [mrComplaint, setMrComplaint] = useState("");
  const [mrBp, setMrBp] = useState("");
  const [mrTemp, setMrTemp] = useState("");
  const [mrNotes, setMrNotes] = useState("");

  // Prescription upload state
  const [rxPatientId, setRxPatientId] = useState(initialPatients[0]?.id ?? "");
  const [rxDoctorId, setRxDoctorId] = useState(initialDoctors[0]?.id ?? "");
  const [rxDate, setRxDate] = useState(new Date().toISOString().slice(0, 10));
  const [rxDiagnosis, setRxDiagnosis] = useState("");
  const [rxInstructions, setRxInstructions] = useState("");
  const [rxFile, setRxFile] = useState<File | null>(null);
  const [rxItems, setRxItems] = useState<MedicineDraft[]>([
    {
      medicine_name: "",
      dosage: "",
      timing: "Morning & Night (After food)",
      duration: "5 days",
      instructions: "",
    },
  ]);

  const todayIso = new Date().toISOString().slice(0, 10);

  const stats = useMemo(() => {
    const todays = appointments.filter((a) => a.appointment_date === todayIso);
    const pending = appointments.filter((a) =>
      ["Scheduled", "Waiting", "In Consultation"].includes(a.status)
    );
    const completed = appointments.filter((a) => a.status === "Completed");
    const availDocs = initialDoctors.filter((d) => d.is_available);
    return {
      totalPatients: patients.length,
      todaysAppointments: todays.length,
      pendingAppointments: pending.length,
      completedAppointments: completed.length,
      availableDoctors: availDocs.length,
    };
  }, [appointments, initialDoctors, patients.length, todayIso]);

  const filteredPatients = useMemo(() => {
    const q = patientSearch.trim().toLowerCase();
    if (!q) return patients;
    return patients.filter(
      (p) =>
        p.full_name.toLowerCase().includes(q) ||
        p.patient_code.toLowerCase().includes(q) ||
        p.contact_number.toLowerCase().includes(q) ||
        (p.email ?? "").toLowerCase().includes(q)
    );
  }, [patients, patientSearch]);

  const filteredDoctorsForAssign = useMemo(() => {
    if (specialtyFilter === "ALL") return initialDoctors;
    return initialDoctors.filter((d) => d.specialty === specialtyFilter);
  }, [initialDoctors, specialtyFilter]);

  const specialties = useMemo(
    () => ["ALL", ...Array.from(new Set(initialDoctors.map((d) => d.specialty)))],
    [initialDoctors]
  );

  const filteredAppointments = useMemo(() => {
    const q = apptSearch.trim().toLowerCase();
    return appointments.filter((a) => {
      if (apptStatusFilter !== "ALL" && a.status !== apptStatusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        (a.patients?.full_name ?? "").toLowerCase().includes(q) ||
        (a.patients?.patient_code ?? "").toLowerCase().includes(q) ||
        (a.doctors?.full_name ?? "").toLowerCase().includes(q) ||
        (a.reason ?? "").toLowerCase().includes(q)
      );
    });
  }, [appointments, apptSearch, apptStatusFilter]);

  function startEditPatient(p: Patient) {
    setEditingPatient(p);
    setPName(p.full_name);
    setPDob(p.date_of_birth ?? "");
    setPGender(p.gender ?? "Prefer not to say");
    setPPhone(p.contact_number);
    setPEmail(p.email ?? "");
    setPAddress(p.address ?? "");
    setPBlood(p.blood_group ?? "");
    setPAllergies(p.allergies ?? "");
    setPDoctorId(p.assigned_doctor_id ?? "");
    setTab("patients");
  }

  function resetPatientForm() {
    setEditingPatient(null);
    setPName("");
    setPDob("");
    setPGender("Prefer not to say");
    setPPhone("");
    setPEmail("");
    setPAddress("");
    setPBlood("");
    setPAllergies("");
    setPDoctorId("");
  }

  async function handleSavePatient(e: React.FormEvent) {
    e.preventDefault();
    setBanner(null);
    if (!pName.trim() || !pPhone.trim()) {
      setBanner({ type: "err", text: "Patient full name and contact number are required." });
      return;
    }
    setBusy(true);
    try {
      const supabase = createClient();
      const payload = {
        full_name: pName.trim(),
        date_of_birth: pDob || null,
        gender: pGender,
        contact_number: pPhone.trim(),
        email: pEmail.trim() || null,
        address: pAddress.trim() || null,
        blood_group: pBlood.trim() || null,
        allergies: pAllergies.trim() || null,
        assigned_doctor_id: pDoctorId || null,
      };

      if (editingPatient) {
        const { data, error } = await supabase
          .from("patients")
          .update(payload)
          .eq("id", editingPatient.id)
          .select("*, doctors(id, full_name, specialty, timings, room_number, contact_phone)")
          .single();
        if (error) throw new Error(error.message);
        setPatients((prev) =>
          prev.map((row) => (row.id === editingPatient.id ? (data as Patient) : row))
        );
        setBanner({ type: "ok", text: `Updated record for ${data.full_name}.` });
      } else {
        const code = `CC-${Math.floor(1000 + Math.random() * 9000)}`;
        const { data, error } = await supabase
          .from("patients")
          .insert({ ...payload, patient_code: code })
          .select("*, doctors(id, full_name, specialty, timings, room_number, contact_phone)")
          .single();
        if (error) throw new Error(error.message);
        setPatients((prev) => [data as Patient, ...prev]);
        setAPatientId(data.id);
        setRxPatientId(data.id);
        setBanner({
          type: "ok",
          text: `Registered ${data.full_name} (${data.patient_code}) in Supabase.`,
        });
      }
      resetPatientForm();
      router.refresh();
    } catch (err) {
      setBanner({
        type: "err",
        text: err instanceof Error ? err.message : "Could not save patient.",
      });
    } finally {
      setBusy(false);
    }
  }

  async function handleCreateAppointment(e: React.FormEvent) {
    e.preventDefault();
    setBanner(null);
    if (!aPatientId || !aDoctorId || !aDate || !aTime.trim()) {
      setBanner({
        type: "err",
        text: "Select patient, doctor, date, and appointment time.",
      });
      return;
    }

    const conflict = appointments.some(
      (a) =>
        a.doctor_id === aDoctorId &&
        a.appointment_date === aDate &&
        a.appointment_time.toLowerCase() === aTime.trim().toLowerCase() &&
        a.status !== "Cancelled"
    );
    if (conflict) {
      setBanner({
        type: "err",
        text: "Scheduling conflict: that doctor already has an active appointment at this date and time.",
      });
      return;
    }

    setBusy(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("appointments")
        .insert({
          patient_id: aPatientId,
          doctor_id: aDoctorId,
          appointment_date: aDate,
          appointment_time: aTime.trim(),
          status: "Scheduled",
          reason: aReason.trim() || null,
        })
        .select(
          "*, patients(id, patient_code, full_name, contact_number), doctors(id, full_name, specialty, room_number, timings, contact_phone)"
        )
        .single();

      if (error) {
        if (error.code === "23505") {
          throw new Error(
            "Conflict prevented by database: doctor already booked for that slot."
          );
        }
        throw new Error(error.message);
      }

      // Also update patient's assigned_doctor_id & send in-app notification
      await supabase
        .from("patients")
        .update({ assigned_doctor_id: aDoctorId })
        .eq("id", aPatientId);

      const targetPatient = patients.find((p) => p.id === aPatientId);
      const targetDoctor = initialDoctors.find((d) => d.id === aDoctorId);
      await supabase.from("notifications").insert({
        user_id: targetPatient?.user_id ?? null,
        patient_id: aPatientId,
        title: "Appointment Scheduled",
        message: `Your consultation with ${
          targetDoctor?.full_name ?? "Doctor"
        } is scheduled for ${aDate} at ${aTime.trim()}.`,
        type: "appointment",
      });

      setAppointments((prev) => [data as Appointment, ...prev]);
      setAReason("");
      setBanner({
        type: "ok",
        text: "Appointment created and patient notified.",
      });
      router.refresh();
    } catch (err) {
      setBanner({
        type: "err",
        text: err instanceof Error ? err.message : "Could not create appointment.",
      });
    } finally {
      setBusy(false);
    }
  }

  async function handleUpdateAppointmentStatus(
    appt: Appointment,
    nextStatus: AppointmentStatus
  ) {
    setBanner(null);
    setBusy(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("appointments")
        .update({ status: nextStatus })
        .eq("id", appt.id)
        .select(
          "*, patients(id, patient_code, full_name, contact_number), doctors(id, full_name, specialty, room_number, timings, contact_phone)"
        )
        .single();
      if (error) throw new Error(error.message);

      setAppointments((prev) =>
        prev.map((row) => (row.id === appt.id ? (data as Appointment) : row))
      );

      const targetPatient = patients.find((p) => p.id === appt.patient_id);
      await supabase.from("notifications").insert({
        user_id: targetPatient?.user_id ?? null,
        patient_id: appt.patient_id,
        title: `Appointment Status: ${nextStatus}`,
        message: `Your appointment on ${appt.appointment_date} (${appt.appointment_time}) is now "${nextStatus}".`,
        type: "appointment",
      });

      setBanner({
        type: "ok",
        text: `Appointment updated to ${nextStatus}.`,
      });
    } catch (err) {
      setBanner({
        type: "err",
        text: err instanceof Error ? err.message : "Status update failed.",
      });
    } finally {
      setBusy(false);
    }
  }

  async function handleAddMedicalRecord(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedPatient || !mrComplaint.trim()) return;
    setBusy(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("patient_medical_records")
        .insert({
          patient_id: selectedPatient.id,
          doctor_id: selectedPatient.assigned_doctor_id || null,
          chief_complaint: mrComplaint.trim(),
          vitals_bp: mrBp.trim() || null,
          vitals_temp: mrTemp.trim() || null,
          clinical_notes: mrNotes.trim() || null,
        })
        .select("*, doctors(full_name, specialty)")
        .single();
      if (error) throw new Error(error.message);
      setMedicalRecords((prev) => [data as MedicalRecord, ...prev]);
      setMrComplaint("");
      setMrBp("");
      setMrTemp("");
      setMrNotes("");
      setBanner({ type: "ok", text: "Clinical visit record saved." });
    } catch (err) {
      setBanner({
        type: "err",
        text: err instanceof Error ? err.message : "Could not save medical record.",
      });
    } finally {
      setBusy(false);
    }
  }

  async function handleUploadPrescription(e: React.FormEvent) {
    e.preventDefault();
    setBanner(null);
    if (!rxPatientId) {
      setBanner({ type: "err", text: "Please select a patient." });
      return;
    }

    const validMeds = rxItems.filter(
      (i) => i.medicine_name.trim() && i.dosage.trim() && i.timing.trim()
    );
    if (validMeds.length === 0 && !rxFile) {
      setBanner({
        type: "err",
        text: "Add at least one medicine entry or attach a prescription document.",
      });
      return;
    }

    setBusy(true);
    try {
      const fd = new FormData();
      fd.append("patient_id", rxPatientId);
      fd.append("doctor_id", rxDoctorId);
      fd.append("prescription_date", rxDate);
      fd.append("diagnosis_summary", rxDiagnosis);
      fd.append("instructions", rxInstructions);
      fd.append("items", JSON.stringify(validMeds));
      if (rxFile) fd.append("file", rxFile);

      const res = await fetch("/api/prescriptions/upload", {
        method: "POST",
        body: fd,
      });
      const json = (await res.json()) as {
        prescription?: Prescription;
        error?: string;
      };
      if (!res.ok || !json.prescription) {
        throw new Error(json.error || "Failed to upload prescription.");
      }

      setBanner({
        type: "ok",
        text: "Digital prescription saved securely and patient notified.",
      });
      setRxDiagnosis("");
      setRxInstructions("");
      setRxFile(null);
      setRxItems([
        {
          medicine_name: "",
          dosage: "",
          timing: "Morning & Night (After food)",
          duration: "5 days",
          instructions: "",
        },
      ]);
      router.refresh();
      // Refresh local list via Supabase client
      const supabase = createClient();
      const { data: refreshed } = await supabase
        .from("prescriptions")
        .select(
          "*, doctors(full_name, specialty), patients(id, patient_code, full_name), prescription_items(*)"
        )
        .order("created_at", { ascending: false });
      if (refreshed) setPrescriptions(refreshed as Prescription[]);
    } catch (err) {
      setBanner({
        type: "err",
        text: err instanceof Error ? err.message : "Upload failed.",
      });
    } finally {
      setBusy(false);
    }
  }

  async function openSecureDocument(rxId: string) {
    setBanner(null);
    try {
      const res = await fetch(`/api/prescriptions/${rxId}/document`);
      const json = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !json.url) {
        throw new Error(json.error || "Could not open prescription file.");
      }
      window.open(json.url, "_blank", "noopener,noreferrer");
    } catch (err) {
      setBanner({
        type: "err",
        text: err instanceof Error ? err.message : "Document access failed.",
      });
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#0E5FD8]">
            Receptionist Operations Desk
          </p>
          <h1 className="text-2xl font-bold text-[#0B1F3A] sm:text-3xl">
            ClinicCare Receptionist Dashboard
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          {(
            [
              ["overview", "Overview"],
              ["patients", "Patients"],
              ["appointments", "Appointments & Doctors"],
              ["prescriptions", "Prescriptions"],
            ] as Array<[TabKey, string]>
          ).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`rounded-xl px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                tab === key
                  ? "bg-[#0B1F3A] text-white shadow-sm"
                  : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {banner && (
        <div
          className={`flex items-center justify-between rounded-xl border px-4 py-3 text-sm ${
            banner.type === "ok"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-800"
          }`}
        >
          <div className="flex items-center gap-2">
            {banner.type === "ok" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" />
            )}
            <span>{banner.text}</span>
          </div>
          <button
            onClick={() => setBanner(null)}
            className="p-1 opacity-70 hover:opacity-100 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* OVERVIEW TAB */}
      {tab === "overview" && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {[
              { label: "Total Patients", value: stats.totalPatients, icon: Users },
              {
                label: "Today's Visits",
                value: stats.todaysAppointments,
                icon: CalendarPlus,
              },
              {
                label: "Pending Queue",
                value: stats.pendingAppointments,
                icon: ClipboardList,
              },
              {
                label: "Completed",
                value: stats.completedAppointments,
                icon: CheckCircle2,
              },
              {
                label: "Available Doctors",
                value: stats.availableDoctors,
                icon: Stethoscope,
              },
            ].map((s) => {
              const Icon = s.icon;
              return (
                <Card key={s.label} className="p-5">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-slate-500">
                      {s.label}
                    </p>
                    <Icon className="h-4 w-4 text-[#0E5FD8]" />
                  </div>
                  <p className="mt-2 text-2xl font-bold text-[#0B1F3A]">
                    {s.value}
                  </p>
                </Card>
              );
            })}
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-[#0B1F3A]">
                  Recent Registrations
                </h2>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setTab("patients")}
                >
                  Manage Patients
                </Button>
              </div>
              {patients.length === 0 ? (
                <p className="text-sm text-slate-500">
                  No patients registered yet.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {patients.slice(0, 5).map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between py-2.5 text-sm"
                    >
                      <div>
                        <p className="font-semibold text-[#0B1F3A]">
                          {p.full_name}{" "}
                          <span className="text-xs font-normal text-slate-500">
                            ({p.patient_code})
                          </span>
                        </p>
                        <p className="text-xs text-slate-500">
                          {p.contact_number} •{" "}
                          {p.doctors?.full_name ?? "No doctor assigned"}
                        </p>
                      </div>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setSelectedPatient(p)}
                      >
                        Profile
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card className="p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-[#0B1F3A]">
                  Active Appointment Queue
                </h2>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setTab("appointments")}
                >
                  All Appointments
                </Button>
              </div>
              {appointments.length === 0 ? (
                <p className="text-sm text-slate-500">
                  No appointments scheduled yet.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {appointments.slice(0, 5).map((a) => (
                    <div
                      key={a.id}
                      className="flex items-center justify-between py-2.5 text-sm"
                    >
                      <div>
                        <p className="font-semibold text-[#0B1F3A]">
                          {a.patients?.full_name ?? "Patient"}
                        </p>
                        <p className="text-xs text-slate-500">
                          {a.appointment_date} at {a.appointment_time} •{" "}
                          {a.doctors?.full_name ?? "Doctor"}
                        </p>
                      </div>
                      <Badge className={statusBadgeTone(a.status)}>
                        {a.status}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </div>
      )}

      {/* PATIENTS TAB */}
      {tab === "patients" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-5 p-6 space-y-4 h-fit">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-base font-bold text-[#0B1F3A]">
                <UserPlus className="h-4 w-4 text-[#0E5FD8]" />
                <span>
                  {editingPatient ? "Edit Patient Record" : "Register New Patient"}
                </span>
              </h2>
              {editingPatient && (
                <Button size="sm" variant="ghost" onClick={resetPatientForm}>
                  Cancel Edit
                </Button>
              )}
            </div>

            <form onSubmit={handleSavePatient} className="space-y-3">
              <div>
                <Label>Full Name *</Label>
                <Input
                  value={pName}
                  onChange={(e) => setPName(e.target.value)}
                  placeholder="Patient full name"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Date of Birth</Label>
                  <Input
                    type="date"
                    value={pDob}
                    onChange={(e) => setPDob(e.target.value)}
                  />
                </div>
                <div>
                  <Label>Gender</Label>
                  <Select
                    value={pGender}
                    onChange={(e) => setPGender(e.target.value)}
                  >
                    <option value="Prefer not to say">Prefer not to say</option>
                    <option value="Female">Female</option>
                    <option value="Male">Male</option>
                    <option value="Other">Other</option>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Contact Number *</Label>
                  <Input
                    value={pPhone}
                    onChange={(e) => setPPhone(e.target.value)}
                    placeholder="+91 98XXX XXXXX"
                    required
                  />
                </div>
                <div>
                  <Label>Email (links patient login)</Label>
                  <Input
                    type="email"
                    value={pEmail}
                    onChange={(e) => setPEmail(e.target.value)}
                    placeholder="patient@example.com"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Blood Group</Label>
                  <Input
                    value={pBlood}
                    onChange={(e) => setPBlood(e.target.value)}
                    placeholder="e.g., O+"
                  />
                </div>
                <div>
                  <Label>Assigned Doctor</Label>
                  <Select
                    value={pDoctorId}
                    onChange={(e) => setPDoctorId(e.target.value)}
                  >
                    <option value="">Unassigned</option>
                    {initialDoctors.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.full_name} ({d.specialty})
                      </option>
                    ))}
                  </Select>
                </div>
              </div>
              <div>
                <Label>Allergies / Notes</Label>
                <Input
                  value={pAllergies}
                  onChange={(e) => setPAllergies(e.target.value)}
                  placeholder="e.g., Penicillin, None known"
                />
              </div>
              <div>
                <Label>Address</Label>
                <Input
                  value={pAddress}
                  onChange={(e) => setPAddress(e.target.value)}
                  placeholder="Residential address"
                />
              </div>
              <Button type="submit" disabled={busy} className="w-full">
                {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>
                  {editingPatient ? "Save Patient Changes" : "Register Patient"}
                </span>
              </Button>
            </form>
          </Card>

          <Card className="lg:col-span-7 p-6 space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="text-base font-bold text-[#0B1F3A]">
                Patient Directory ({filteredPatients.length})
              </h2>
              <div className="relative w-full sm:w-72">
                <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <Input
                  value={patientSearch}
                  onChange={(e) => setPatientSearch(e.target.value)}
                  placeholder="Search name, ID (CC-...), phone..."
                  className="pl-9"
                />
              </div>
            </div>

            {filteredPatients.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500">
                No patients match your search.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 text-slate-500 uppercase">
                    <tr>
                      <th className="py-2.5 pr-3">Patient</th>
                      <th className="py-2.5 pr-3">Contact</th>
                      <th className="py-2.5 pr-3">Doctor</th>
                      <th className="py-2.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredPatients.map((p) => (
                      <tr key={p.id} className="hover:bg-slate-50/70">
                        <td className="py-3 pr-3">
                          <p className="font-semibold text-[#0B1F3A]">
                            {p.full_name}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {p.patient_code}
                            {p.blood_group ? ` • ${p.blood_group}` : ""}
                          </p>
                        </td>
                        <td className="py-3 pr-3 text-slate-600">
                          <p>{p.contact_number}</p>
                          {p.email && (
                            <p className="text-[11px] text-slate-400">
                              {p.email}
                            </p>
                          )}
                        </td>
                        <td className="py-3 pr-3 text-slate-700">
                          {p.doctors?.full_name ?? "—"}
                        </td>
                        <td className="py-3 text-right space-x-1">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setSelectedPatient(p)}
                          >
                            View
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => startEditPatient(p)}
                            title="Edit patient"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      )}

      {/* APPOINTMENTS & DOCTOR ASSIGNMENT TAB */}
      {tab === "appointments" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-5 p-6 space-y-4 h-fit">
            <h2 className="flex items-center gap-2 text-base font-bold text-[#0B1F3A]">
              <CalendarPlus className="h-4 w-4 text-[#0E5FD8]" />
              <span>Assign Doctor &amp; Book Appointment</span>
            </h2>
            <form onSubmit={handleCreateAppointment} className="space-y-3">
              <div>
                <Label>Patient *</Label>
                <Select
                  value={aPatientId}
                  onChange={(e) => setAPatientId(e.target.value)}
                  required
                >
                  <option value="">Select patient...</option>
                  {patients.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.full_name} ({p.patient_code})
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label>Filter Doctor by Specialty</Label>
                <Select
                  value={specialtyFilter}
                  onChange={(e) => {
                    const nextSpec = e.target.value;
                    setSpecialtyFilter(nextSpec);
                    const matching =
                      nextSpec === "ALL"
                        ? initialDoctors
                        : initialDoctors.filter((d) => d.specialty === nextSpec);
                    if (matching[0]) setADoctorId(matching[0].id);
                  }}
                >
                  {specialties.map((s) => (
                    <option key={s} value={s}>
                      {s === "ALL" ? "All Specialties" : s}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label>Select Doctor *</Label>
                <Select
                  value={aDoctorId}
                  onChange={(e) => setADoctorId(e.target.value)}
                  required
                >
                  {filteredDoctorsForAssign.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.full_name} — {d.specialty} ({d.next_available_slot})
                    </option>
                  ))}
                </Select>
              </div>
              {(() => {
                const doc = initialDoctors.find((d) => d.id === aDoctorId);
                if (!doc) return null;
                return (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700 space-y-1">
                    <p className="font-semibold text-[#0B1F3A]">
                      {doc.room_number} • Timings: {doc.timings}
                    </p>
                    <p>
                      Next Available Slot:{" "}
                      <strong className="text-[#0D9488]">
                        {doc.next_available_slot}
                      </strong>
                    </p>
                  </div>
                );
              })()}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Date *</Label>
                  <Input
                    type="date"
                    value={aDate}
                    onChange={(e) => setADate(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <Label>Time Slot *</Label>
                  <Input
                    value={aTime}
                    onChange={(e) => setATime(e.target.value)}
                    placeholder="e.g., 10:30 AM"
                    required
                  />
                </div>
              </div>
              <div>
                <Label>Reason for Visit</Label>
                <Input
                  value={aReason}
                  onChange={(e) => setAReason(e.target.value)}
                  placeholder="e.g., Follow-up consultation"
                />
              </div>
              <Button type="submit" disabled={busy} className="w-full">
                {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>Create Appointment</span>
              </Button>
            </form>
          </Card>

          <Card className="lg:col-span-7 p-6 space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="text-base font-bold text-[#0B1F3A]">
                Daily Patient Queue ({filteredAppointments.length})
              </h2>
              <div className="flex flex-wrap gap-2">
                <Input
                  value={apptSearch}
                  onChange={(e) => setApptSearch(e.target.value)}
                  placeholder="Search patient or doctor..."
                  className="w-48"
                />
                <Select
                  value={apptStatusFilter}
                  onChange={(e) => setApptStatusFilter(e.target.value)}
                  className="w-40"
                >
                  <option value="ALL">All Statuses</option>
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            {filteredAppointments.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500">
                No appointments match the current filter.
              </p>
            ) : (
              <div className="space-y-3">
                {filteredAppointments.map((a) => (
                  <div
                    key={a.id}
                    className="flex flex-col gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-bold text-[#0B1F3A]">
                          {a.patients?.full_name ?? "Patient"}
                        </p>
                        <span className="text-xs text-slate-500">
                          ({a.patients?.patient_code})
                        </span>
                        <Badge className={statusBadgeTone(a.status)}>
                          {a.status}
                        </Badge>
                      </div>
                      <p className="text-xs text-slate-600">
                        {a.appointment_date} at {a.appointment_time} •{" "}
                        {a.doctors?.full_name} ({a.doctors?.room_number})
                      </p>
                      {a.reason && (
                        <p className="text-xs text-slate-500">
                          Reason: {a.reason}
                        </p>
                      )}
                    </div>
                    <div className="w-full sm:w-44">
                      <Select
                        value={a.status}
                        disabled={busy}
                        onChange={(e) =>
                          handleUpdateAppointmentStatus(
                            a,
                            e.target.value as AppointmentStatus
                          )
                        }
                      >
                        {STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </Select>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {/* PRESCRIPTIONS TAB */}
      {tab === "prescriptions" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-6 p-6 space-y-4 h-fit">
            <h2 className="flex items-center gap-2 text-base font-bold text-[#0B1F3A]">
              <FilePlus2 className="h-4 w-4 text-[#0E5FD8]" />
              <span>Upload Digital Prescription</span>
            </h2>
            <form onSubmit={handleUploadPrescription} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Patient *</Label>
                  <Select
                    value={rxPatientId}
                    onChange={(e) => setRxPatientId(e.target.value)}
                    required
                  >
                    <option value="">Select patient...</option>
                    {patients.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.full_name} ({p.patient_code})
                      </option>
                    ))}
                  </Select>
                </div>
                <div>
                  <Label>Prescribing Doctor</Label>
                  <Select
                    value={rxDoctorId}
                    onChange={(e) => setRxDoctorId(e.target.value)}
                  >
                    {initialDoctors.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.full_name}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Prescription Date</Label>
                  <Input
                    type="date"
                    value={rxDate}
                    onChange={(e) => setRxDate(e.target.value)}
                  />
                </div>
                <div>
                  <Label>Prescription File (PDF / Image)</Label>
                  <Input
                    type="file"
                    accept=".pdf,image/png,image/jpeg,image/webp"
                    onChange={(e) => setRxFile(e.target.files?.[0] ?? null)}
                    className="pt-1.5 text-xs"
                  />
                </div>
              </div>
              <div>
                <Label>Diagnosis / Visit Summary</Label>
                <Input
                  value={rxDiagnosis}
                  onChange={(e) => setRxDiagnosis(e.target.value)}
                  placeholder="e.g., Routine follow-up"
                />
              </div>
              <div>
                <Label>General Instructions</Label>
                <Textarea
                  rows={2}
                  value={rxInstructions}
                  onChange={(e) => setRxInstructions(e.target.value)}
                  placeholder="Dietary or rest advice recorded by doctor"
                />
              </div>

              <div className="space-y-2 border-t border-slate-100 pt-3">
                <div className="flex items-center justify-between">
                  <Label className="mb-0">Recorded Medicines</Label>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      setRxItems((prev) => [
                        ...prev,
                        {
                          medicine_name: "",
                          dosage: "",
                          timing: "Morning & Night",
                          duration: "5 days",
                          instructions: "",
                        },
                      ])
                    }
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add Medicine</span>
                  </Button>
                </div>
                {rxItems.map((item, idx) => (
                  <div
                    key={idx}
                    className="grid gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:grid-cols-2"
                  >
                    <Input
                      placeholder="Medicine name"
                      value={item.medicine_name}
                      onChange={(e) =>
                        setRxItems((prev) =>
                          prev.map((row, i) =>
                            i === idx
                              ? { ...row, medicine_name: e.target.value }
                              : row
                          )
                        )
                      }
                    />
                    <Input
                      placeholder="Dosage (e.g., 1 tablet)"
                      value={item.dosage}
                      onChange={(e) =>
                        setRxItems((prev) =>
                          prev.map((row, i) =>
                            i === idx ? { ...row, dosage: e.target.value } : row
                          )
                        )
                      }
                    />
                    <Input
                      placeholder="Timing (e.g., After meals)"
                      value={item.timing}
                      onChange={(e) =>
                        setRxItems((prev) =>
                          prev.map((row, i) =>
                            i === idx ? { ...row, timing: e.target.value } : row
                          )
                        )
                      }
                    />
                    <div className="flex gap-2">
                      <Input
                        placeholder="Duration (e.g., 5 days)"
                        value={item.duration}
                        onChange={(e) =>
                          setRxItems((prev) =>
                            prev.map((row, i) =>
                              i === idx
                                ? { ...row, duration: e.target.value }
                                : row
                            )
                          )
                        }
                      />
                      {rxItems.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setRxItems((prev) =>
                              prev.filter((_, i) => i !== idx)
                            )
                          }
                          className="rounded-lg border border-slate-200 bg-white px-2 text-rose-600 hover:bg-rose-50 cursor-pointer"
                          title="Remove medicine"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <Button type="submit" disabled={busy} className="w-full">
                {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>Save Prescription &amp; Notify Patient</span>
              </Button>
            </form>
          </Card>

          <Card className="lg:col-span-6 p-6 space-y-4">
            <h2 className="text-base font-bold text-[#0B1F3A]">
              Recent Digital Prescriptions ({prescriptions.length})
            </h2>
            {prescriptions.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500">
                No prescriptions uploaded yet.
              </p>
            ) : (
              <div className="space-y-3">
                {prescriptions.map((rx) => (
                  <div
                    key={rx.id}
                    className="rounded-xl border border-slate-200 p-4 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-[#0B1F3A]">
                          {rx.patients?.full_name ?? "Patient"} (
                          {rx.patients?.patient_code})
                        </p>
                        <p className="text-xs text-slate-500">
                          {formatDisplayDate(rx.prescription_date)} •{" "}
                          {rx.doctors?.full_name ?? "Clinic Doctor"}
                        </p>
                      </div>
                      {rx.document_path && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => openSecureDocument(rx.id)}
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          <span>View File</span>
                        </Button>
                      )}
                    </div>
                    {rx.diagnosis_summary && (
                      <p className="text-xs text-slate-700">
                        {rx.diagnosis_summary}
                      </p>
                    )}
                    {(rx.prescription_items?.length ?? 0) > 0 && (
                      <ul className="space-y-1 rounded-lg bg-slate-50 p-2.5 text-xs text-slate-700">
                        {rx.prescription_items!.map((item) => (
                          <li key={item.id}>
                            <strong>{item.medicine_name}</strong> — {item.dosage}{" "}
                            ({item.timing}
                            {item.duration ? `, ${item.duration}` : ""})
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {/* PATIENT PROFILE MODAL */}
      {selectedPatient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <Card className="max-h-[90vh] w-full max-w-2xl overflow-y-auto p-6 space-y-5">
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div>
                <p className="text-xs font-bold uppercase text-[#0E5FD8]">
                  Patient Profile • {selectedPatient.patient_code}
                </p>
                <h3 className="text-xl font-bold text-[#0B1F3A]">
                  {selectedPatient.full_name}
                </h3>
                <p className="text-xs text-slate-600 mt-1">
                  Phone: {selectedPatient.contact_number} • Email:{" "}
                  {selectedPatient.email ?? "—"} • Blood:{" "}
                  {selectedPatient.blood_group ?? "—"}
                </p>
              </div>
              <button
                onClick={() => setSelectedPatient(null)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 text-xs">
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="font-semibold text-slate-500">Address</p>
                <p className="text-[#0B1F3A] mt-0.5">
                  {selectedPatient.address ?? "Not recorded"}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="font-semibold text-slate-500">Allergies</p>
                <p className="text-[#0B1F3A] mt-0.5">
                  {selectedPatient.allergies ?? "None recorded"}
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <h4 className="flex items-center gap-2 text-sm font-bold text-[#0B1F3A]">
                <FileText className="h-4 w-4 text-[#0D9488]" />
                <span>Add Clinical Visit Record</span>
              </h4>
              <form
                onSubmit={handleAddMedicalRecord}
                className="grid gap-2.5 sm:grid-cols-2"
              >
                <Input
                  placeholder="Chief complaint *"
                  value={mrComplaint}
                  onChange={(e) => setMrComplaint(e.target.value)}
                  className="sm:col-span-2"
                  required
                />
                <Input
                  placeholder="BP (e.g., 120/80)"
                  value={mrBp}
                  onChange={(e) => setMrBp(e.target.value)}
                />
                <Input
                  placeholder="Temp (e.g., 98.6 F)"
                  value={mrTemp}
                  onChange={(e) => setMrTemp(e.target.value)}
                />
                <Textarea
                  rows={2}
                  placeholder="Clinical notes"
                  value={mrNotes}
                  onChange={(e) => setMrNotes(e.target.value)}
                  className="sm:col-span-2"
                />
                <Button type="submit" size="sm" disabled={busy}>
                  Save Visit Record
                </Button>
              </form>
            </div>

            <div className="space-y-2">
              <h4 className="text-sm font-bold text-[#0B1F3A]">
                Visit &amp; Appointment History
              </h4>
              {medicalRecords
                .filter((m) => m.patient_id === selectedPatient.id)
                .map((m) => (
                  <div
                    key={m.id}
                    className="rounded-xl border border-slate-200 p-3 text-xs space-y-1"
                  >
                    <p className="font-semibold text-[#0B1F3A]">
                      {formatDisplayDate(m.visit_date)} — {m.chief_complaint}
                    </p>
                    <p className="text-slate-600">
                      BP: {m.vitals_bp ?? "—"} • Temp: {m.vitals_temp ?? "—"}
                    </p>
                    {m.clinical_notes && (
                      <p className="text-slate-500">{m.clinical_notes}</p>
                    )}
                  </div>
                ))}
              {appointments
                .filter((a) => a.patient_id === selectedPatient.id)
                .map((a) => (
                  <div
                    key={a.id}
                    className="flex items-center justify-between rounded-xl border border-slate-200 p-3 text-xs"
                  >
                    <span>
                      {a.appointment_date} ({a.appointment_time}) •{" "}
                      {a.doctors?.full_name}
                    </span>
                    <Badge className={statusBadgeTone(a.status)}>
                      {a.status}
                    </Badge>
                  </div>
                ))}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
