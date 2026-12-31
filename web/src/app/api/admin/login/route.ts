import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { createAdminSession, COOKIE_NAME } from "@/lib/admin-auth";


export async function POST(request: NextRequest) {
  try {
    const configuredPassword = process.env.ADMIN_PASSWORD;
    if (!configuredPassword || !process.env.ADMIN_SESSION_SECRET) {
      return NextResponse.json(
        { error: "Admin credentials are not configured on the server." },
        { status: 503 }
      );
    }

    const body = await request.json();
    const supplied = String(body.password || "");
    const expectedBuffer = Buffer.from(configuredPassword);
    const suppliedBuffer = Buffer.from(supplied);

    const valid = suppliedBuffer.length === expectedBuffer.length &&
      timingSafeEqual(suppliedBuffer, expectedBuffer);

    if (!valid) {
      return NextResponse.json({ error: "Incorrect admin password." }, { status: 401 });
    }

    const session = createAdminSession();
    const response = NextResponse.json({ success: true });

    response.cookies.set(COOKIE_NAME, session.value, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/",
      maxAge: session.maxAge,
    });

    return response;
  } catch {
    return NextResponse.json({ error: "Unable to sign in." }, { status: 400 });
  }
}
