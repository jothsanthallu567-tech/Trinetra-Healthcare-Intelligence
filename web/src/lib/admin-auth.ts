import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";

const COOKIE_NAME = "trinetra_admin_session";
const SESSION_DURATION = 8 * 60 * 60 * 1000;

function sign(value: string) {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret) throw new Error("Admin session secret is not configured.");
  return createHmac("sha256", secret).update(value).digest("hex");
}

export function createAdminSession() {
  const expires = String(Date.now() + SESSION_DURATION);
  return { value: `${expires}.${sign(expires)}`, maxAge: SESSION_DURATION / 1000 };
}

export async function isAdminAuthenticated() {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret) return false;

  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return false;

  const [expires, signature] = token.split(".");
  if (!expires || !signature || !/^\d+$/.test(expires)) return false;
  if (Number(expires) < Date.now()) return false;

  const expected = Buffer.from(sign(expires), "hex");
  const received = Buffer.from(signature, "hex");

  return received.length === expected.length &&
    timingSafeEqual(received, expected);
}

export { COOKIE_NAME };
