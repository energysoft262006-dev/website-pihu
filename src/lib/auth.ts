import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import type { Patient, Profile, UserRole } from "@/types/clinic";

export interface SessionContext {
  configured: boolean;
  userId: string | null;
  email: string | null;
  profile: Profile | null;
  patient: Patient | null;
}

export async function getSessionContext(): Promise<SessionContext> {
  if (!isSupabaseConfigured()) {
    return {
      configured: false,
      userId: null,
      email: null,
      profile: null,
      patient: null,
    };
  }

  const supabase = await createClient();
  if (!supabase) {
    return {
      configured: false,
      userId: null,
      email: null,
      profile: null,
      patient: null,
    };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      configured: true,
      userId: null,
      email: null,
      profile: null,
      patient: null,
    };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  let patient: Patient | null = null;
  if (!profile || profile.role === "patient") {
    const { data: patientRow } = await supabase
      .from("patients")
      .select(
        "*, doctors(id, full_name, specialty, timings, room_number, contact_phone)"
      )
      .eq("user_id", user.id)
      .maybeSingle();
    patient = (patientRow as Patient | null) ?? null;
  }

  return {
    configured: true,
    userId: user.id,
    email: user.email ?? null,
    profile: (profile as Profile | null) ?? null,
    patient,
  };
}

export async function requireRole(role: UserRole): Promise<SessionContext> {
  const ctx = await getSessionContext();
  if (!ctx.configured) {
    return ctx;
  }
  if (!ctx.userId || !ctx.profile) {
    redirect("/login");
  }
  if (ctx.profile.role !== role) {
    redirect(ctx.profile.role === "receptionist" ? "/receptionist" : "/patient");
  }
  return ctx;
}
