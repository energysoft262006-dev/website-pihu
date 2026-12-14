import { NextResponse } from "next/server";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase environment variables are not configured." },
      { status: 503 }
    );
  }

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: "Server client unavailable." }, { status: 500 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as {
    full_name?: string;
    contact_number?: string;
    date_of_birth?: string;
    gender?: string;
    address?: string;
  };

  const fullName = body.full_name?.trim() || user.user_metadata?.full_name || "Patient";
  const contactNumber = body.contact_number?.trim() || user.user_metadata?.phone || "Not provided";
  const email = user.email ?? null;

  // Check if this user already has a linked patient record
  const { data: existingOwn } = await supabase
    .from("patients")
    .select("id, patient_code")
    .eq("user_id", user.id)
    .maybeSingle();

  if (existingOwn) {
    return NextResponse.json({ patient: existingOwn });
  }

  // If receptionist pre-registered this patient by email, link via admin client (if available)
  const admin = createAdminClient();
  if (admin && email) {
    const { data: preRegistered } = await admin
      .from("patients")
      .select("id, patient_code, user_id")
      .ilike("email", email)
      .is("user_id", null)
      .maybeSingle();

    if (preRegistered) {
      const { data: linked, error: linkErr } = await admin
        .from("patients")
        .update({ user_id: user.id })
        .eq("id", preRegistered.id)
        .select("id, patient_code")
        .single();

      if (!linkErr && linked) {
        return NextResponse.json({ patient: linked, linkedExisting: true });
      }
    }
  }

  // Otherwise create a new patient record for this authenticated user
  const code = `CC-${Math.floor(1000 + Math.random() * 9000)}`;
  const { data: created, error } = await supabase
    .from("patients")
    .insert({
      patient_code: code,
      user_id: user.id,
      full_name: fullName,
      contact_number: contactNumber,
      email,
      date_of_birth: body.date_of_birth || null,
      gender: body.gender || "Prefer not to say",
      address: body.address?.trim() || null,
    })
    .select("id, patient_code")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ patient: created }, { status: 201 });
}
