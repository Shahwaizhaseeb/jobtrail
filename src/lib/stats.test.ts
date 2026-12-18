import { describe, expect, it } from "vitest";
import type { Application, Status } from "./schemas";
import { computeStats, formatAgo, matchesQuery, needsFollowUp } from "./stats";

const NOW = Date.parse("2026-06-15T12:00:00Z");
const daysAgo = (n: number) => new Date(NOW - n * 86_400_000).toISOString();

function app(status: Status, overrides: Partial<Application> = {}): Application {
  return {
    id: 1,
    company: "Acme",
    role: "Engineer",
    location: "Remote",
    url: "",
    salary: "",
    status,
    jobDescription: "",
    notes: "",
    appliedAt: status === "wishlist" ? null : daysAgo(3).slice(0, 10),
    createdAt: daysAgo(10),
    updatedAt: daysAgo(3),
    analysis: null,
    coverLetter: null,
    ...overrides,
  };
}

describe("computeStats", () => {
  it("returns zeros, not NaN, for an empty board", () => {
    const s = computeStats([], NOW);
    expect(s.total).toBe(0);
    expect(s.responseRate).toBe(0);
    expect(s.interviewRate).toBe(0);
  });

  it("excludes the wishlist from submitted and rates", () => {
    const s = computeStats(
      [app("wishlist"), app("applied"), app("interview"), app("offer"), app("rejected")],
      NOW,
    );
    expect(s.total).toBe(5);
    expect(s.submitted).toBe(4);
    expect(s.active).toBe(2);
    expect(s.responseRate).toBe(75); // interview + offer + rejected of 4
    expect(s.interviewRate).toBe(50); // interview + offer of 4
  });

  it("counts applications from the last 7 days", () => {
    const s = computeStats(
      [
        app("applied", { appliedAt: daysAgo(2).slice(0, 10) }),
        app("applied", { appliedAt: daysAgo(20).slice(0, 10) }),
      ],
      NOW,
    );
    expect(s.appliedLast7Days).toBe(1);
  });
});

describe("needsFollowUp", () => {
  it("flags applications silent for a week or more", () => {
    expect(
      needsFollowUp(
        app("applied", { appliedAt: daysAgo(9).slice(0, 10), updatedAt: daysAgo(9) }),
        NOW,
      ),
    ).toBe(true);
  });

  it("ignores recent activity, other stages and missing dates", () => {
    expect(needsFollowUp(app("applied", { appliedAt: daysAgo(9).slice(0, 10) }), NOW)).toBe(false);
    expect(needsFollowUp(app("interview", { updatedAt: daysAgo(30) }), NOW)).toBe(false);
    expect(needsFollowUp(app("applied", { appliedAt: null, updatedAt: daysAgo(30) }), NOW)).toBe(
      false,
    );
  });
});

describe("formatAgo", () => {
  it.each([
    [0, "today"],
    [1, "1 day ago"],
    [12, "12 days ago"],
    [45, "1 month ago"],
    [95, "3 months ago"],
  ])("%i days → %s", (days, expected) => {
    expect(formatAgo(daysAgo(days), NOW)).toBe(expected);
  });
});

describe("matchesQuery", () => {
  it("matches company, role, location and notes case-insensitively", () => {
    const a = app("applied", { company: "Stripe", notes: "Referred by Sam" });
    expect(matchesQuery(a, "stripe")).toBe(true);
    expect(matchesQuery(a, "SAM")).toBe(true);
    expect(matchesQuery(a, "  ")).toBe(true);
    expect(matchesQuery(a, "google")).toBe(false);
  });
});
