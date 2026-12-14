import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase not configured." }, { status: 503 });
  }

  const { id } = await context.params;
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

  // RLS guarantees only receptionists or the owning patient can read this row
  const { data: rx, error } = await supabase
    .from("prescriptions")
    .select("id, document_path, document_name")
    .eq("id", id)
    .maybeSingle();

  if (error || !rx) {
    return NextResponse.json(
      { error: "Prescription not found or access denied." },
      { status: 404 }
    );
  }

  if (!rx.document_path) {
    return NextResponse.json(
      { error: "No attachment was uploaded for this prescription." },
      { status: 404 }
    );
  }

  const { data: signed, error: signErr } = await supabase.storage
    .from("prescriptions")
    .createSignedUrl(rx.document_path, 120);

  if (signErr || !signed?.signedUrl) {
    return NextResponse.json(
      { error: signErr?.message ?? "Could not generate secure document URL." },
      { status: 400 }
    );
  }

  return NextResponse.json({
    url: signed.signedUrl,
    name: rx.document_name ?? "prescription",
  });
}
