
import { NextRequest, NextResponse } from "next/server";
import { requireTrinetraAdmin } from "@/lib/trinetra-admin";

export async function GET() {
  const auth = await requireTrinetraAdmin();
  if (auth.response) return auth.response;

  const { data, error } = await auth.supabase
    .from("trinetra_site_settings")
    .select("maintenance_enabled, maintenance_until, maintenance_message")
    .eq("setting_key", "global")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ settings: data });
}

export async function PATCH(request: NextRequest) {
  const auth = await requireTrinetraAdmin();
  if (auth.response) return auth.response;

  try {
    const body = await request.json();
    const enabled = body.enabled === true;
    const message = typeof body.message === "string" && body.message.trim()
      ? body.message.trim().slice(0, 500)
      : "We are performing scheduled maintenance to improve our services.";

    let until: string | null = null;
    if (body.maintenanceUntil) {
      const parsed = new Date(body.maintenanceUntil);
      if (Number.isNaN(parsed.getTime())) {
        return NextResponse.json({ error: "Invalid estimated completion date and time." }, { status: 400 });
      }
      until = parsed.toISOString();
    }

    const { data, error } = await auth.supabase
      .from("trinetra_site_settings")
      .update({
        maintenance_enabled: enabled,
        maintenance_until: until,
        maintenance_message: message,
        updated_at: new Date().toISOString(),
      })
      .eq("setting_key", "global")
      .select("maintenance_enabled, maintenance_until, maintenance_message")
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ success: true, settings: data });
  } catch {
    return NextResponse.json({ error: "Could not update maintenance settings." }, { status: 400 });
  }
}
