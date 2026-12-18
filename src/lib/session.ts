/**
 * Pure session-token logic (no Next.js imports, so it's unit-testable).
 * Token format: `owner.<expiresMs>.<hmac>`, signed with a key derived from the
 * password, so changing ADMIN_PASSWORD invalidates every existing session.
 */
import { createHmac, timingSafeEqual } from "node:crypto";

function sign(secret: string, payload: string) {
  return createHmac("sha256", secret).update(payload).digest("base64url");
}

function safeEqual(a: string, b: string) {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

export function createToken(secret: string, ttlMs: number, now = Date.now()): string {
  const payload = `owner.${now + ttlMs}`;
  return `${payload}.${sign(secret, payload)}`;
}

export function verifyToken(secret: string, token: string, now = Date.now()): boolean {
  const i = token.lastIndexOf(".");
  if (i <= 0) return false;
  const payload = token.slice(0, i);
  const [subject, expires] = payload.split(".");
  return (
    subject === "owner" &&
    Number(expires) > now &&
    safeEqual(token.slice(i + 1), sign(secret, payload))
  );
}

/** Constant-time password check (compares HMACs so lengths don't leak). */
export function passwordMatches(secret: string, given: string, expected: string): boolean {
  if (!expected) return false;
  return safeEqual(sign(secret, `pw:${given}`), sign(secret, `pw:${expected}`));
}

/** Fixed-window rate limiter: `limit` attempts per `windowMs` per key. */
export function createRateLimiter(limit: number, windowMs: number) {
  const hits = new Map<string, { count: number; resetAt: number }>();
  return {
    /** Records an attempt; returns ms until the key may retry, or 0 if allowed. */
    hit(key: string, now = Date.now()): number {
      const entry = hits.get(key);
      if (!entry || entry.resetAt <= now) {
        hits.set(key, { count: 1, resetAt: now + windowMs });
        return 0;
      }
      entry.count++;
      return entry.count > limit ? entry.resetAt - now : 0;
    },
    reset(key: string) {
      hits.delete(key);
    },
  };
}
