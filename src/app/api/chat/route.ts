import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import type { ClinicSettings, Doctor } from "@/types/clinic";

const FALLBACK_CLINIC: Omit<ClinicSettings, "id"> = {
  clinic_name: "ClinicCare Medical Centre",
  tagline: "Digitising Clinic Operations & Communication",
  timings: "Mon - Sat: 8:30 AM - 8:00 PM | Sun: 9:30 AM - 1:30 PM",
  address: "24 Health Avenue, Sector 14, Knowledge Park",
  phone: "+91 98100 24500",
  email: "care@cliniccare.example",
  consultation_fee_default: 500,
  services: [
    "General Medicine & Preventive Health",
    "Pediatrics & Immunization",
    "Cardiology Consultation & ECG",
    "Dermatology & Skin Care",
    "Orthopedics & Joint Care",
    "Digital Prescriptions & Follow-up Tracking",
  ],
  emergency_note:
    "For urgent medical emergencies, please call 112 / 108 or visit the nearest hospital emergency department.",
};

function hasMedicalSafetyTrigger(text: string): boolean {
  const lower = text.toLowerCase();
  const triggers = [
    "diagnose",
    "diagnosis",
    "what disease",
    "do i have",
    "prescribe",
    "which medicine should i take",
    "what medicine for",
    "change my dose",
    "increase dose",
    "decrease dose",
    "stop taking",
    "double the dose",
    "chest pain",
    "difficulty breathing",
    "shortness of breath",
    "bleeding",
    "fever",
    "symptom",
    "headache",
    "rash",
    "infection",
  ];
  return triggers.some((t) => lower.includes(t));
}

function buildRuleBasedReply(params: {
  message: string;
  clinic: Omit<ClinicSettings, "id">;
  doctors: Doctor[];
  isAuthenticatedPatient: boolean;
  patientAppointmentsSummary: string | null;
  patientPrescriptionsSummary: string | null;
}): string {
  const q = params.message.toLowerCase();

  // 1. Strict medical safety guardrail first
  if (hasMedicalSafetyTrigger(q)) {
    return (
      "I am ClinicAssist AI, an operational clinic assistant — I cannot diagnose conditions, prescribe medicines, or recommend changing any prescribed dose.\n\n" +
      "If you are experiencing symptoms, please consult a qualified doctor at our clinic. " +
      params.clinic.emergency_note +
      "\n\nYou can also view our available specialists in the Doctor Directory or ask the reception desk to schedule a consultation."
    );
  }

  // 2. Authenticated patient's own appointment status
  if (
    q.includes("appointment") ||
    q.includes("booking") ||
    q.includes("my slot") ||
    q.includes("my visit") ||
    q.includes("status")
  ) {
    if (params.isAuthenticatedPatient && params.patientAppointmentsSummary) {
      return params.patientAppointmentsSummary;
    }
    return (
      "To view your personal appointment status, please sign in with your Patient account and open your Patient Dashboard. " +
      `New appointments can be coordinated through our reception desk at ${params.clinic.phone}.`
    );
  }

  // 3. Authenticated patient's own prescription / medication schedule
  if (
    q.includes("prescription") ||
    q.includes("medicine") ||
    q.includes("medication") ||
    q.includes("dosage") ||
    q.includes("schedule")
  ) {
    if (params.isAuthenticatedPatient && params.patientPrescriptionsSummary) {
      return (
        params.patientPrescriptionsSummary +
        "\n\nReminder: Always follow the exact timing and dosage recorded by your doctor. Never change a dose without consulting your physician."
      );
    }
    return "For privacy and security, prescription and medication schedules are only shown to signed-in patients for their own records. Please log in to your Patient Dashboard.";
  }

  // 4. Timings & hours
  if (q.includes("timing") || q.includes("hour") || q.includes("open") || q.includes("close")) {
    return `**${params.clinic.clinic_name} Timings:**\n${params.clinic.timings}\n\nContact desk: ${params.clinic.phone}`;
  }

  // 5. Location & contact
  if (
    q.includes("location") ||
    q.includes("address") ||
    q.includes("where") ||
    q.includes("contact") ||
    q.includes("phone")
  ) {
    return `**Clinic Location & Contact:**\nAddress: ${params.clinic.address}\nPhone: ${params.clinic.phone}\nEmail: ${params.clinic.email}`;
  }

  // 6. Fees
  if (q.includes("fee") || q.includes("cost") || q.includes("price") || q.includes("charge")) {
    const docFees =
      params.doctors.length > 0
        ? params.doctors
            .map((d) => `• ${d.full_name} (${d.specialty}): ₹${d.consultation_fee}`)
            .join("\n")
        : `Standard consultation starts at ₹${params.clinic.consultation_fee_default}.`;
    return `**Consultation Fees:**\n${docFees}`;
  }

  // 7. Doctors & availability
  if (q.includes("doctor") || q.includes("specialist") || q.includes("available") || q.includes("slot")) {
    if (params.doctors.length === 0) {
      return "Please check the Doctor Directory page for live doctor timings and next available slots.";
    }
    const list = params.doctors
      .map(
        (d) =>
          `• **${d.full_name}** — ${d.specialty} (${d.room_number})\n  Timings: ${d.timings} | Status: ${
            d.is_available ? `Available (Next: ${d.next_available_slot})` : `Next: ${d.next_available_slot}`
          }`
      )
      .join("\n");
    return `**ClinicCare Doctor Availability:**\n${list}`;
  }

  // 8. Services
  if (q.includes("service") || q.includes("procedure") || q.includes("facility") || q.includes("department")) {
    return `**Available Clinic Services:**\n${params.clinic.services.map((s) => `• ${s}`).join("\n")}`;
  }

  // 9. Registration guidance
  if (q.includes("register") || q.includes("sign up") || q.includes("account") || q.includes("login")) {
    return (
      "**Patient Registration Guide:**\n" +
      "1. Click **Register / Sign In** in the top navigation.\n" +
      "2. Create your Patient account using your email and contact number.\n" +
      "3. Once signed in, your Patient Dashboard displays your assigned doctor, upcoming appointments, digital prescriptions, and reminders."
    );
  }

  return (
    `Hello! I am **ClinicAssist AI** for ${params.clinic.clinic_name}. I can help you with:\n` +
    "• Clinic timings, address, and contact details\n" +
    "• Doctor availability, specialties, and consultation fees\n" +
    "• Clinic services and patient registration steps\n" +
    "• Your own appointment status and recorded medication schedule (when signed in as a patient)\n\n" +
    "How can I assist you today?"
  );
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as { message?: string };
  const message = body.message?.trim();

  if (!message) {
    return NextResponse.json({ error: "Please enter a question." }, { status: 400 });
  }

  let clinic: Omit<ClinicSettings, "id"> = FALLBACK_CLINIC;
  let doctors: Doctor[] = [];
  let isAuthenticatedPatient = false;
  let patientAppointmentsSummary: string | null = null;
  let patientPrescriptionsSummary: string | null = null;

  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    if (supabase) {
      const [{ data: clinicRow }, { data: doctorRows }, { data: authData }] =
        await Promise.all([
          supabase.from("clinic_settings").select("*").limit(1).maybeSingle(),
          supabase.from("doctors").select("*").order("full_name"),
          supabase.auth.getUser(),
        ]);

      if (clinicRow) clinic = clinicRow as ClinicSettings;
      if (doctorRows) doctors = doctorRows as Doctor[];

      if (authData.user) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("role")
          .eq("id", authData.user.id)
          .maybeSingle();

        if (profile?.role === "patient") {
          isAuthenticatedPatient = true;
          const { data: patient } = await supabase
            .from("patients")
            .select("id, full_name, patient_code")
            .eq("user_id", authData.user.id)
            .maybeSingle();

          if (patient) {
            const [{ data: appts }, { data: rxs }] = await Promise.all([
              supabase
                .from("appointments")
                .select("appointment_date, appointment_time, status, doctors(full_name, specialty, room_number)")
                .eq("patient_id", patient.id)
                .order("appointment_date", { ascending: false })
                .limit(3),
              supabase
                .from("prescriptions")
                .select("prescription_date, instructions, doctors(full_name), prescription_items(medicine_name, dosage, timing, duration)")
                .eq("patient_id", patient.id)
                .order("prescription_date", { ascending: false })
                .limit(2),
            ]);

            if (appts && appts.length > 0) {
              patientAppointmentsSummary =
                "**Your Recent Appointments:**\n" +
                appts
                  .map((a) => {
                    const doc = a.doctors as unknown as { full_name?: string; specialty?: string; room_number?: string } | null;
                    return `• ${a.appointment_date} at ${a.appointment_time} — **${a.status}** (${doc?.full_name ?? "Doctor"}, ${doc?.room_number ?? ""})`;
                  })
                  .join("\n");
            } else {
              patientAppointmentsSummary =
                "You currently have no appointments recorded. Please contact the reception desk to book a slot.";
            }

            if (rxs && rxs.length > 0) {
              const latest = rxs[0];
              const items = (latest.prescription_items ?? []) as Array<{
                medicine_name: string;
                dosage: string;
                timing: string;
                duration: string | null;
              }>;
              patientPrescriptionsSummary =
                `**Your Latest Recorded Prescription (${latest.prescription_date}):**\n` +
                (items.length > 0
                  ? items
                      .map(
                        (i) =>
                          `• ${i.medicine_name}: ${i.dosage} — ${i.timing}${i.duration ? ` (${i.duration})` : ""}`
                      )
                      .join("\n")
                  : "Prescription document is available in your dashboard.");
            } else {
              patientPrescriptionsSummary =
                "No digital prescriptions are currently recorded on your account.";
            }
          }
        }
      }
    }
  }

  // Optional external LLM only for non-PII, non-diagnostic general clinic questions
  const openAiKey = process.env.OPENAI_API_KEY;
  const isPersonalQuery =
    isAuthenticatedPatient &&
    /(my |appointment|prescription|medicine|medication|dosage|status)/i.test(message);

  if (openAiKey && !isPersonalQuery && !hasMedicalSafetyTrigger(message)) {
    try {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${openAiKey}`,
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          temperature: 0.3,
          max_tokens: 280,
          messages: [
            {
              role: "system",
              content:
                `You are ClinicAssist AI for ${clinic.clinic_name}. Timings: ${clinic.timings}. Address: ${clinic.address}. Phone: ${clinic.phone}. Services: ${clinic.services.join(", ")}. ` +
                "Never diagnose diseases, never prescribe medication, never recommend changing doses, and always advise consulting a qualified doctor for medical symptoms.",
            },
            { role: "user", content: message },
          ],
        }),
      });

      if (res.ok) {
        const json = (await res.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        const aiReply = json.choices?.[0]?.message?.content?.trim();
        if (aiReply) {
          return NextResponse.json({
            reply: aiReply,
            source: "ai",
          });
        }
      }
    } catch {
      // Fall back seamlessly to rule-based engine
    }
  }

  const reply = buildRuleBasedReply({
    message,
    clinic,
    doctors,
    isAuthenticatedPatient,
    patientAppointmentsSummary,
    patientPrescriptionsSummary,
  });

  return NextResponse.json({
    reply,
    source: "rule-based",
  });
}
