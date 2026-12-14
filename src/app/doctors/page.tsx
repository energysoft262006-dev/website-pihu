import React from "react";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { SetupNotice } from "@/components/SetupNotice";
import { DoctorDirectoryClient } from "@/components/DoctorDirectoryClient";
import type { Doctor } from "@/types/clinic";

export default async function DoctorsPage() {
  const configured = isSupabaseConfigured();
  let doctors: Doctor[] = [];

  if (configured) {
    const supabase = await createClient();
    if (supabase) {
      const { data } = await supabase
        .from("doctors")
        .select("*")
        .order("full_name");
      doctors = (data as Doctor[]) ?? [];
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      {!configured && <SetupNotice context="Doctor Directory" />}

      <div className="space-y-1">
        <p className="text-xs font-bold uppercase tracking-wider text-[#0E5FD8]">
          ClinicCare Specialists
        </p>
        <h1 className="text-2xl font-bold text-[#0B1F3A] sm:text-3xl">
          Doctor Directory &amp; Consultation Timings
        </h1>
        <p className="text-sm text-slate-600">
          Search specialists, view room numbers, timings, contact details, and
          next available appointment slots.
        </p>
      </div>

      <DoctorDirectoryClient doctors={doctors} />
    </div>
  );
}
