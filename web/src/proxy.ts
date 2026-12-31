import { createServerClient } from "@supabase/ssr";
import { NextRequest, NextResponse } from "next/server";

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!supabaseUrl || !supabaseKey) {
    console.error("Supabase environment variables are missing.");
    return NextResponse.redirect(new URL("/login?error=configuration", request.url));
  }

  const supabase = createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });

        response = NextResponse.next({ request });

        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
      },
    },
  });


  const pathname = request.nextUrl.pathname;

  // Read the global maintenance switch. The setting is publicly readable,
  // while only approved TRINETRA administrators can change it.
  const { data: maintenance } = await supabase
    .from("trinetra_site_settings")
    .select("maintenance_enabled")
    .eq("setting_key", "global")
    .maybeSingle();

  const maintenanceOn = maintenance?.maintenance_enabled === true;

  // Keep administration and the maintenance status endpoint available.
  if (maintenanceOn && pathname.startsWith("/api/")) {
    if (
      !pathname.startsWith("/api/admin/") &&
      pathname !== "/api/maintenance"
    ) {
      return NextResponse.json(
        {
          error: "TRINETRA is under maintenance.",
          maintenance: true,
        },
        {
          status: 503,
          headers: { "Cache-Control": "no-store" },
        }
      );
    }
  }

  // API routes retain their own authentication when maintenance is OFF.
  // During maintenance, the block above rejects service APIs while admin APIs
  // continue to enforce their own administrator authentication.
  if (pathname.startsWith("/api/")) return response;

  if (
    maintenanceOn &&
    !pathname.startsWith("/api/") &&
    pathname !== "/maintenance" &&
    pathname !== "/trinetra-admin" &&
    pathname !== "/admin"
  ) {
    return NextResponse.redirect(new URL("/maintenance", request.url));
  }


  // Keep the public homepage and login page accessible.
  if (pathname === "/" || pathname === "/login" || pathname === "/trinetra-admin") {
    return response;
  }

  // Verify the user with Supabase; never trust client-side session data alone.
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname + request.nextUrl.search);
    return NextResponse.redirect(loginUrl);
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role, approval_status")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError || !profile) {
    await supabase.auth.signOut();
    return NextResponse.redirect(new URL("/login?error=profile", request.url));
  }

  if (maintenanceOn && profile.role !== "admin") {
    return NextResponse.redirect(new URL("/maintenance", request.url));
  }

  if (profile.approval_status !== "approved") {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("status", profile.approval_status || "pending");
    return NextResponse.redirect(loginUrl);
  }

  // Only the TRINETRA Admin account can enter the administration portal.
  if (pathname.startsWith("/admin") && profile.role !== "admin") {
    return NextResponse.redirect(new URL("/services", request.url));
  }

  // Only approved hospital professionals can enter staff operations.
  if (
    pathname.startsWith("/staff") &&
    !["doctor", "nurse", "hospital_management"].includes(profile.role)
  ) {
    return NextResponse.redirect(new URL("/services", request.url));
  }

  response.headers.set("Cache-Control", "private, no-store, max-age=0");
  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|brand/|images/).*)",
  ],
};
