
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export async function GET() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !key) {
    return NextResponse.json(
      { error: "Maintenance status is unavailable." },
      { status: 503 }
    );
  }

  const supabase = createClient(url, key);
  const { data, error } = await supabase
    .from("trinetra_site_settings")
    .select("maintenance_enabled, maintenance_until, maintenance_message")
    .eq("setting_key", "global")
    .single();

  if (error) {
    return NextResponse.json(
      { error: "Maintenance status is unavailable." },
      { status: 503 }
    );
  }

  return NextResponse.json(data, {
    headers: { "Cache-Control": "no-store" },
  });
}
