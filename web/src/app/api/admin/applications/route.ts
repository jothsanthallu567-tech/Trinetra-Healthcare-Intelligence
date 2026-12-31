import { NextRequest, NextResponse } from "next/server";
import { requireTrinetraAdmin } from "@/lib/trinetra-admin";

export async function GET() {
  const auth = await requireTrinetraAdmin();
  if (auth.response) return auth.response;

  const { data, error } = await auth.supabase
    .from("professional_applications")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ applications: data || [] });
}

export async function PATCH(request: NextRequest) {
  const auth = await requireTrinetraAdmin();
  if (auth.response) return auth.response;

  try {
    const body = await request.json();
    const applicationId = String(body.applicationId || "");
    const decision = String(body.decision || "");
    const hospitalId = body.hospitalId ? String(body.hospitalId) : null;
    const notes = String(body.notes || "").slice(0, 2000);

    if (!applicationId || !["approved", "rejected"].includes(decision)) {
      return NextResponse.json({ error: "Invalid review request." }, { status: 400 });
    }

    const { data, error } = await auth.supabase.rpc(
      "review_trinetra_application",
      {
        p_application_id: applicationId,
        p_decision: decision,
        p_hospital_id: hospitalId,
        p_admin_notes: notes || null,
      }
    );

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json(data);
  } catch {
    return NextResponse.json({ error: "Unable to review application." }, { status: 400 });
  }
}
