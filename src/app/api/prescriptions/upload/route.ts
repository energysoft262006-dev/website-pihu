import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";

interface RxItemInput {
  medicine_name: string;
  dosage: string;
  timing: string;
  duration?: string;
  instructions?: string;
}

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase is not configured." },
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

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (profile?.role !== "receptionist") {
    return NextResponse.json(
      { error: "Only receptionists can upload prescriptions." },
      { status: 403 }
    );
  }

  const formData = await request.formData();
  const patientId = String(formData.get("patient_id") ?? "").trim();
  const doctorId = String(formData.get("doctor_id") ?? "").trim() || null;
  const appointmentId = String(formData.get("appointment_id") ?? "").trim() || null;
  const prescriptionDate =
    String(formData.get("prescription_date") ?? "").trim() ||
    new Date().toISOString().slice(0, 10);
  const diagnosisSummary =
    String(formData.get("diagnosis_summary") ?? "").trim() || null;
  const instructions = String(formData.get("instructions") ?? "").trim() || null;
  const itemsRaw = String(formData.get("items") ?? "[]");
  const file = formData.get("file");

  if (!patientId) {
    return NextResponse.json({ error: "Patient is required." }, { status: 400 });
  }

  let parsedItems: RxItemInput[] = [];
  try {
    parsedItems = JSON.parse(itemsRaw) as RxItemInput[];
  } catch {
    return NextResponse.json({ error: "Invalid medicine list format." }, { status: 400 });
  }

  let documentPath: string | null = null;
  let documentName: string | null = null;

  if (file instanceof File && file.size > 0) {
    const allowedTypes = [
      "application/pdf",
      "image/png",
      "image/jpeg",
      "image/webp",
    ];
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        { error: "Only PDF, PNG, JPG, or WEBP prescription files are allowed." },
        { status: 400 }
      );
    }
    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json(
        { error: "Prescription file must be 5 MB or smaller." },
        { status: 400 }
      );
    }

    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const objectPath = `${patientId}/${Date.now()}_${safeName}`;
    const buffer = Buffer.from(await file.arrayBuffer());

    const { error: uploadErr } = await supabase.storage
      .from("prescriptions")
      .upload(objectPath, buffer, {
        contentType: file.type,
        upsert: false,
      });

    if (uploadErr) {
      return NextResponse.json(
        { error: `File upload failed: ${uploadErr.message}` },
        { status: 400 }
      );
    }

    documentPath = objectPath;
    documentName = file.name;
  }

  const { data: rx, error: rxErr } = await supabase
    .from("prescriptions")
    .insert({
      patient_id: patientId,
      doctor_id: doctorId,
      appointment_id: appointmentId,
      prescription_date: prescriptionDate,
      diagnosis_summary: diagnosisSummary,
      instructions,
      document_path: documentPath,
      document_name: documentName,
      uploaded_by: user.id,
    })
    .select("*")
    .single();

  if (rxErr || !rx) {
    return NextResponse.json(
      { error: rxErr?.message ?? "Could not save prescription." },
      { status: 400 }
    );
  }

  const validItems = parsedItems.filter(
    (item) => item.medicine_name?.trim() && item.dosage?.trim() && item.timing?.trim()
  );

  if (validItems.length > 0) {
    const { error: itemsErr } = await supabase.from("prescription_items").insert(
      validItems.map((item) => ({
        prescription_id: rx.id,
        medicine_name: item.medicine_name.trim(),
        dosage: item.dosage.trim(),
        timing: item.timing.trim(),
        duration: item.duration?.trim() || null,
        instructions: item.instructions?.trim() || null,
      }))
    );

    if (itemsErr) {
      return NextResponse.json(
        { error: `Prescription saved, but medicines failed: ${itemsErr.message}` },
        { status: 400 }
      );
    }
  }

  // Create an in-app notification for the patient
  const { data: patientRow } = await supabase
    .from("patients")
    .select("user_id, full_name")
    .eq("id", patientId)
    .maybeSingle();

  await supabase.from("notifications").insert({
    user_id: patientRow?.user_id ?? null,
    patient_id: patientId,
    title: "New Digital Prescription Added",
    message: `A prescription dated ${prescriptionDate} is now available in your ClinicCare dashboard.`,
    type: "prescription",
  });

  return NextResponse.json({ prescription: rx }, { status: 201 });
}
