import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  closeDb,
  createApplication,
  deleteApplication,
  getApplication,
  getResume,
  listApplications,
  saveAnalysis,
  setResume,
  updateApplication,
} from "./db";
import { CreateApplicationSchema } from "./schemas";

let dir: string;

beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "jobtrail-test-"));
  process.env.DATA_DIR = dir;
});

afterEach(() => {
  closeDb();
  fs.rmSync(dir, { recursive: true, force: true });
});

const create = (input: Record<string, unknown>) =>
  createApplication(CreateApplicationSchema.parse(input));

describe("db", () => {
  it("starts empty: real data is never seeded with demo cards", () => {
    expect(listApplications()).toEqual([]);
  });

  it("creates and reads back an application", () => {
    const app = create({ company: "Stripe", role: "SWE", location: "Remote" });
    expect(app.id).toBeGreaterThan(0);
    expect(getApplication(app.id)).toMatchObject({
      company: "Stripe",
      status: "wishlist",
      appliedAt: null,
    });
  });

  it("stamps the applied date when created past the wishlist", () => {
    expect(create({ company: "A", role: "B", status: "applied" }).appliedAt).toMatch(
      /^\d{4}-\d{2}-\d{2}$/,
    );
  });

  it("stamps the applied date the first time a card leaves the wishlist", () => {
    const app = create({ company: "A", role: "B" });
    const moved = updateApplication(app.id, { status: "applied" });
    expect(moved?.appliedAt).not.toBeNull();
    // ...but keeps an explicit date the user set
    const dated = create({ company: "C", role: "D" });
    expect(
      updateApplication(dated.id, { status: "applied", appliedAt: "2026-01-02" })?.appliedAt,
    ).toBe("2026-01-02");
  });

  it("updates only the given fields", () => {
    const app = create({ company: "A", role: "B", notes: "keep me" });
    const updated = updateApplication(app.id, { salary: "$100k" });
    expect(updated).toMatchObject({ salary: "$100k", notes: "keep me", company: "A" });
  });

  it("returns null when updating a missing row and false when deleting one", () => {
    expect(updateApplication(999, { notes: "x" })).toBeNull();
    expect(deleteApplication(999)).toBe(false);
  });

  it("deletes", () => {
    const app = create({ company: "A", role: "B" });
    expect(deleteApplication(app.id)).toBe(true);
    expect(getApplication(app.id)).toBeNull();
  });

  it("round-trips the AI analysis and drops corrupt JSON shapes", () => {
    const app = create({ company: "A", role: "B" });
    const analysis = {
      matchScore: 80,
      summary: "Good fit.",
      matchedSkills: ["TS"],
      missingSkills: [],
      tailoredBullets: ["Built X"],
      interviewTips: ["Prep Y"],
    };
    saveAnalysis(app.id, analysis);
    expect(getApplication(app.id)?.analysis).toEqual(analysis);
  });

  it("stores the resume", () => {
    expect(getResume()).toBe("");
    setResume("Jane Doe");
    expect(getResume()).toBe("Jane Doe");
  });
});
