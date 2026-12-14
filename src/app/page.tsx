import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarCheck2,
  ClipboardList,
  Clock,
  FileText,
  Lock,
  MapPin,
  MessageSquareHeart,
  Phone,
  ShieldCheck,
  Stethoscope,
  Users,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getSessionContext } from "@/lib/auth";
import { SetupNotice } from "@/components/SetupNotice";
import { Card } from "@/components/ui/primitives";
import type { ClinicSettings, Doctor } from "@/types/clinic";

export default async function HomePage() {
  const ctx = await getSessionContext();
  let clinic: Omit<ClinicSettings, "id"> | null = null;
  let doctorCount = 0;

  if (ctx.configured) {
    const supabase = await createClient();
    if (supabase) {
      const [{ data: c }, { count }] = await Promise.all([
        supabase.from("clinic_settings").select("*").limit(1).maybeSingle(),
        supabase.from("doctors").select("id", { count: "exact", head: true }),
      ]);
      if (c) clinic = c as ClinicSettings;
      doctorCount = count ?? 0;
    }
  }

  const displayClinic = clinic ?? {
    clinic_name: "ClinicCare Medical Centre",
    tagline: "Digitising Clinic Operations & Communication",
    timings: "Mon - Sat: 8:30 AM - 8:00 PM | Sun: 9:30 AM - 1:30 PM",
    address: "24 Health Avenue, Sector 14, Knowledge Park",
    phone: "+91 98100 24500",
    email: "care@cliniccare.example",
    consultation_fee_default: 500,
    services: [
      "General Medicine",
      "Cardiology",
      "Pediatrics",
      "Orthopedics",
      "Dermatology",
    ],
    emergency_note:
      "For urgent medical emergencies, call 112 / 108 or visit the nearest hospital ER.",
  };

  const portalHref =
    ctx.profile?.role === "receptionist"
      ? "/receptionist"
      : ctx.profile?.role === "patient"
      ? "/patient"
      : "/login";

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-12">
      {!ctx.configured && <SetupNotice context="Overview" />}

      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-3xl bg-[#0B1F3A] px-6 py-12 text-white shadow-xl sm:px-12 sm:py-16">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1 text-xs font-medium text-[#5EEAD4]">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Design Thinking Prototype • Role-Based Cloud Clinic System</span>
            </div>
            <h1 className="text-3xl font-bold tracking-tight sm:text-5xl leading-tight">
              Digitising Clinic Operations &amp; Communication
            </h1>
            <p className="max-w-2xl text-base text-slate-300 leading-relaxed">
              Replacing paper-based registers, lost prescriptions, and manual queues
              with a unified digital platform for receptionists, doctors, and
              patients — backed by PostgreSQL Row Level Security and ClinicAssist AI.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href={portalHref}
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#0E5FD8] px-6 text-sm font-semibold text-white shadow-md hover:bg-[#0B4EB5] transition-colors"
              >
                <span>
                  {ctx.userId ? "Open My Dashboard" : "Sign In to Portal"}
                </span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/doctors"
                className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-5 text-sm font-semibold text-white hover:bg-white/15 transition-colors"
              >
                <Stethoscope className="h-4 w-4 text-[#2DD4BF]" />
                <span>Doctor Directory</span>
              </Link>
              {!ctx.userId && (
                <Link
                  href="/register"
                  className="inline-flex h-11 items-center gap-2 rounded-xl border border-[#2DD4BF]/40 bg-[#0D9488]/20 px-5 text-sm font-semibold text-[#5EEAD4] hover:bg-[#0D9488]/30 transition-colors"
                >
                  <span>Patient Registration</span>
                </Link>
              )}
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-white/15 bg-white/5 p-6 backdrop-blur-sm space-y-4">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#5EEAD4]">
                    Live Clinic Information
                  </p>
                  <p className="text-lg font-bold">{displayClinic.clinic_name}</p>
                </div>
                <span className="rounded-full bg-emerald-500/20 px-2.5 py-1 text-xs font-medium text-emerald-300">
                  {doctorCount > 0 ? `${doctorCount} Specialists` : "Cloud Ready"}
                </span>
              </div>
              <div className="space-y-3 text-sm text-slate-200">
                <div className="flex items-start gap-2.5">
                  <Clock className="h-4 w-4 mt-0.5 shrink-0 text-[#2DD4BF]" />
                  <span>{displayClinic.timings}</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <MapPin className="h-4 w-4 mt-0.5 shrink-0 text-[#2DD4BF]" />
                  <span>{displayClinic.address}</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <Phone className="h-4 w-4 mt-0.5 shrink-0 text-[#2DD4BF]" />
                  <span>{displayClinic.phone}</span>
                </div>
              </div>
              <div className="rounded-xl bg-white/10 p-3 text-xs text-slate-300">
                Need help? Click <strong>ClinicAssist AI</strong> in the bottom-right
                corner for instant clinic timings, doctor availability, or patient
                schedule help.
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Core Capabilities */}
      <section className="space-y-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#0E5FD8]">
              Unified Healthcare Workflow
            </p>
            <h2 className="text-2xl font-bold text-[#0B1F3A]">
              Designed for Receptionists &amp; Patients
            </h2>
          </div>
          <Link
            href="/doctors"
            className="text-sm font-semibold text-[#0E5FD8] hover:underline"
          >
            Browse Doctor Directory →
          </Link>
        </div>

        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {[
            {
              icon: ClipboardList,
              title: "Digital Patient Records",
              desc: "Register patients once with unique ClinicCare IDs, search by name or contact, and review complete visit histories.",
            },
            {
              icon: CalendarCheck2,
              title: "Conflict-Free Scheduling",
              desc: "Assign doctors by specialty and timings with database-enforced slot conflict prevention and live status tracking.",
            },
            {
              icon: FileText,
              title: "Private Digital Prescriptions",
              desc: "Upload prescription PDFs/images to private encrypted cloud storage and record structured medicine schedules.",
            },
            {
              icon: Users,
              title: "Dedicated Patient Portal",
              desc: "Patients log in securely to see upcoming appointments, assigned doctor details, medicines, and notifications.",
            },
            {
              icon: MessageSquareHeart,
              title: "ClinicAssist AI Chatbot",
              desc: "Answers timings, fees, doctor availability, and signed-in patient queries with strict medical safety guardrails.",
            },
            {
              icon: Lock,
              title: "Row Level Security (RLS)",
              desc: "PostgreSQL policies ensure patients never access another patient's medical or prescription records.",
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.title} className="p-6 space-y-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0E5FD8]/10 text-[#0E5FD8]">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="text-base font-bold text-[#0B1F3A]">
                  {item.title}
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {item.desc}
                </p>
              </Card>
            );
          })}
        </div>
      </section>
    </div>
  );
}
