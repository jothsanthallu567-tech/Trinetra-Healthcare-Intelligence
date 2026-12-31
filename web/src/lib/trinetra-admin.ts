import { createClient } from "@/lib/supabase/server";

export async function requireTrinetraAdmin() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();

  if (error || !user) {
    return { supabase, user: null, response: Response.json(
      { error: "Authentication required." }, { status: 401 }
    ) };
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role, approval_status")
    .eq("id", user.id)
    .single();

  if (
    profileError ||
    profile?.role !== "admin" ||
    profile?.approval_status !== "approved"
  ) {
    return { supabase, user: null, response: Response.json(
      { error: "TRINETRA Admin access required." }, { status: 403 }
    ) };
  }

  return { supabase, user, response: null };
}
