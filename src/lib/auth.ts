import "server-only";
import { cookies } from "next/headers";
import { createToken, passwordMatches, verifyToken } from "./session";

/**
 * Single-owner auth.
 * - Local dev with no ADMIN_PASSWORD: everyone is the owner.
 * - Production: visitors get the read-only demo; the owner signs in with
 *   ADMIN_PASSWORD and gets a signed, httpOnly session cookie.
 * - Production with no ADMIN_PASSWORD: fails closed (demo only).
 */
const COOKIE = "jt_session";
const TTL_MS = 30 * 24 * 60 * 60 * 1000;

const password = () => process.env.ADMIN_PASSWORD ?? "";
const secret = () => `${process.env.SESSION_SECRET ?? ""}:${password()}`;

export const authEnabled = () => Boolean(password()) || process.env.NODE_ENV === "production";

export const checkPassword = (given: string) => passwordMatches(secret(), given, password());

export async function isOwner(): Promise<boolean> {
  if (!authEnabled()) return true;
  if (!password()) return false;
  const token = (await cookies()).get(COOKIE)?.value;
  return Boolean(token && verifyToken(secret(), token));
}

export async function startSession() {
  (await cookies()).set(COOKIE, createToken(secret(), TTL_MS), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: TTL_MS / 1000,
  });
}

export async function endSession() {
  (await cookies()).delete(COOKIE);
}
