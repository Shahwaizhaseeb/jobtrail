import { describe, expect, it } from "vitest";
import { createRateLimiter, createToken, passwordMatches, verifyToken } from "./session";

const SECRET = "test-secret";
const HOUR = 3_600_000;

describe("session tokens", () => {
  it("verifies a fresh token", () => {
    expect(verifyToken(SECRET, createToken(SECRET, HOUR))).toBe(true);
  });

  it("rejects expired tokens", () => {
    const token = createToken(SECRET, HOUR, 0);
    expect(verifyToken(SECRET, token, 2 * HOUR)).toBe(false);
  });

  it("rejects tokens signed with another secret (e.g. after a password change)", () => {
    expect(verifyToken("other", createToken(SECRET, HOUR))).toBe(false);
  });

  it("rejects tampered or malformed tokens", () => {
    const token = createToken(SECRET, HOUR);
    const [, expires, sig] = token.split(".");
    expect(verifyToken(SECRET, `owner.${Number(expires) + HOUR * 1000}.${sig}`)).toBe(false);
    expect(verifyToken(SECRET, `admin.${expires}.${sig}`)).toBe(false);
    expect(verifyToken(SECRET, "garbage")).toBe(false);
    expect(verifyToken(SECRET, "")).toBe(false);
  });
});

describe("passwordMatches", () => {
  it("matches only the exact password", () => {
    expect(passwordMatches(SECRET, "hunter2", "hunter2")).toBe(true);
    expect(passwordMatches(SECRET, "hunter3", "hunter2")).toBe(false);
    expect(passwordMatches(SECRET, "hunter2 ", "hunter2")).toBe(false);
  });

  it("never matches when no password is configured", () => {
    expect(passwordMatches(SECRET, "", "")).toBe(false);
  });
});

describe("createRateLimiter", () => {
  it("allows `limit` attempts per window, then blocks until it resets", () => {
    const limiter = createRateLimiter(3, 1000);
    expect([0, 1, 2].map(() => limiter.hit("ip", 0))).toEqual([0, 0, 0]);
    expect(limiter.hit("ip", 400)).toBe(600);
    expect(limiter.hit("ip", 1000)).toBe(0); // new window
  });

  it("tracks keys independently and supports reset", () => {
    const limiter = createRateLimiter(1, 1000);
    limiter.hit("a", 0);
    expect(limiter.hit("a", 0)).toBeGreaterThan(0);
    expect(limiter.hit("b", 0)).toBe(0);
    limiter.reset("a");
    expect(limiter.hit("a", 0)).toBe(0);
  });
});
