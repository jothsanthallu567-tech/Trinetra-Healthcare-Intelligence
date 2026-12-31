import { NextRequest, NextResponse } from "next/server";
import { requireTrinetraAdmin } from "@/lib/trinetra-admin";

export async function GET() {
  const auth = await requireTrinetraAdmin();
  if (auth.response) return auth.response;

  const { data, error } = await auth.supabase
    .from("trinetra_hospitals")
    .select("*")
    .order("name");

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ hospitals: data || [] });
}

export async function POST(request: NextRequest) {
  const auth = await requireTrinetraAdmin();
  if (auth.response) return auth.response;

  try {
    const body = await request.json();
    const name = String(body.name || "").trim();
    const code = String(body.hospitalCode || "").trim().toUpperCase();
    const address = String(body.address || "").trim();
    const city = String(body.city || "").trim();
    const district = String(body.district || "").trim();
    const state = String(body.state || "").trim();
    const type = String(body.hospitalType || "Government").trim();

    if (!name || !code || !address || !city || !state) {
      return NextResponse.json(
        { error: "Name, code, address, city and state are required." },
        { status: 400 }
      );
    }

    const { data, error } = await auth.supabase
      .from("trinetra_hospitals")
      .insert({
        name,
        hospital_code: code,
        address,
        city,
        district: district || null,
        state,
        hospital_type: type,
      })
      .select()
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ hospital: data }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Unable to register hospital." }, { status: 400 });
  }
}
