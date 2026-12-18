import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

/**
 * Single-owner auth.
 * - ADMIN_PASSWORD unset (local dev): everyone is the owner.
 * - ADMIN_PASSWORD set (deployed): visitors get the read-only demo; the owner
 *   signs in with the password and gets an HMAC-signed, httpOnly session cookie.
 */
const COOKIE = "jt_session";
const MAX_AGE_S = 60 * 60 * 24 * 30;

// Fail closed: a production build with no password is demo-only, never wide open.
export const authEnabled = () =>
  Boolean(process.env.ADMIN_PASSWORD) || process.env.NODE_ENV === "production";

function key() {
  return `${process.env.SESSION_SECRET ?? ""}:${process.env.ADMIN_PASSWORD}`;
}

function sign(payload: string) {
  return createHmac("sha256", key()).update(payload).digest("base64url");
}

function safeEqual(a: string, b: string) {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

export function checkPassword(password: string) {
  const expected = process.env.ADMIN_PASSWORD ?? "";
  // Compare HMACs so length differences don't leak through timing.
  return Boolean(expected) && safeEqual(sign(`pw:${password}`), sign(`pw:${expected}`));
}

export async function startSession() {
  const expires = Date.now() + MAX_AGE_S * 1000;
  const payload = `owner.${expires}`;
  (await cookies()).set(COOKIE, `${payload}.${sign(payload)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE_S,
  });
}

export async function endSession() {
  (await cookies()).delete(COOKIE);
}

export async function isOwner(): Promise<boolean> {
  if (!authEnabled()) return true;
  if (!process.env.ADMIN_PASSWORD) return false;
  const value = (await cookies()).get(COOKIE)?.value;
  if (!value) return false;
  const i = value.lastIndexOf(".");
  const payload = value.slice(0, i);
  const sig = value.slice(i + 1);
  const expires = Number(payload.split(".")[1]);
  return safeEqual(sig, sign(payload)) && expires > Date.now();
}

/** Returns a 401 response for non-owners, or null when the request may proceed. */
export async function requireOwner(): Promise<Response | null> {
  return (await isOwner())
    ? null
    : Response.json({ error: "Sign in to make changes." }, { status: 401 });
}
