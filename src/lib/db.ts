import "server-only";
import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
import {
  STATUSES,
  type AiAnalysis,
  type Application,
  type ApplicationInput,
  type Status,
} from "./types";

import { SAMPLES } from "./demo";

// On Railway, DATA_DIR points at the mounted volume so data survives redeploys.
const DATA_DIR = process.env.DATA_DIR || path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "jobtrail.db");

// Reuse one connection across hot reloads in dev.
const globalForDb = globalThis as unknown as { __jobtrailDb?: DatabaseSync };

function open(): DatabaseSync {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const db = new DatabaseSync(DB_PATH);
  db.exec(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS applications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      company TEXT NOT NULL,
      role TEXT NOT NULL,
      location TEXT NOT NULL DEFAULT '',
      url TEXT NOT NULL DEFAULT '',
      salary TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'wishlist',
      job_description TEXT NOT NULL DEFAULT '',
      notes TEXT NOT NULL DEFAULT '',
      applied_at TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      analysis TEXT,
      cover_letter TEXT
    );
    CREATE TABLE IF NOT EXISTS profile (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      resume TEXT NOT NULL DEFAULT ''
    );
    INSERT OR IGNORE INTO profile (id, resume) VALUES (1, '');
  `);
  seedIfEmpty(db);
  return db;
}

export function db(): DatabaseSync {
  if (!globalForDb.__jobtrailDb) globalForDb.__jobtrailDb = open();
  return globalForDb.__jobtrailDb;
}

type Row = Record<string, string | number | null>;

function toApplication(r: Row): Application {
  return {
    id: Number(r.id),
    company: String(r.company),
    role: String(r.role),
    location: String(r.location ?? ""),
    url: String(r.url ?? ""),
    salary: String(r.salary ?? ""),
    status: (STATUSES as readonly string[]).includes(String(r.status))
      ? (r.status as Status)
      : "wishlist",
    jobDescription: String(r.job_description ?? ""),
    notes: String(r.notes ?? ""),
    appliedAt: r.applied_at ? String(r.applied_at) : null,
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
    analysis: r.analysis ? (JSON.parse(String(r.analysis)) as AiAnalysis) : null,
    coverLetter: r.cover_letter ? String(r.cover_letter) : null,
  };
}

export function listApplications(): Application[] {
  const rows = db()
    .prepare("SELECT * FROM applications ORDER BY updated_at DESC")
    .all() as Row[];
  return rows.map(toApplication);
}

export function getApplication(id: number): Application | null {
  const row = db().prepare("SELECT * FROM applications WHERE id = ?").get(id) as
    | Row
    | undefined;
  return row ? toApplication(row) : null;
}

const COLUMN: Record<keyof ApplicationInput, string> = {
  company: "company",
  role: "role",
  location: "location",
  url: "url",
  salary: "salary",
  status: "status",
  jobDescription: "job_description",
  notes: "notes",
  appliedAt: "applied_at",
};

function clean(input: ApplicationInput): ApplicationInput {
  const out: ApplicationInput = {};
  for (const key of Object.keys(COLUMN) as (keyof ApplicationInput)[]) {
    if (input[key] === undefined) continue;
    if (key === "status") {
      if ((STATUSES as readonly string[]).includes(String(input.status)))
        out.status = input.status;
      continue;
    }
    if (key === "appliedAt") {
      out.appliedAt = input.appliedAt ? String(input.appliedAt) : null;
      continue;
    }
    (out as Record<string, string>)[key] = String(input[key]).slice(0, 50_000);
  }
  return out;
}

export function createApplication(input: ApplicationInput): Application {
  const data = clean(input);
  if (!data.company?.trim() || !data.role?.trim()) {
    throw new Error("Company and role are required");
  }
  const now = new Date().toISOString();
  if (data.status && data.status !== "wishlist" && !data.appliedAt) {
    data.appliedAt = now.slice(0, 10);
  }
  const keys = Object.keys(data) as (keyof ApplicationInput)[];
  const cols = [...keys.map((k) => COLUMN[k]), "created_at", "updated_at"];
  const values = [...keys.map((k) => data[k] ?? null), now, now];
  const result = db()
    .prepare(
      `INSERT INTO applications (${cols.join(", ")}) VALUES (${cols
        .map(() => "?")
        .join(", ")})`,
    )
    .run(...values);
  return getApplication(Number(result.lastInsertRowid))!;
}

export function updateApplication(
  id: number,
  input: ApplicationInput,
): Application | null {
  const existing = getApplication(id);
  if (!existing) return null;
  const data = clean(input);
  // Stamp the applied date the first time a card leaves the wishlist.
  if (
    data.status &&
    data.status !== "wishlist" &&
    !existing.appliedAt &&
    data.appliedAt === undefined
  ) {
    data.appliedAt = new Date().toISOString().slice(0, 10);
  }
  const keys = Object.keys(data) as (keyof ApplicationInput)[];
  if (keys.length === 0) return existing;
  const sets = [...keys.map((k) => `${COLUMN[k]} = ?`), "updated_at = ?"];
  db()
    .prepare(`UPDATE applications SET ${sets.join(", ")} WHERE id = ?`)
    .run(...keys.map((k) => data[k] ?? null), new Date().toISOString(), id);
  return getApplication(id);
}

export function deleteApplication(id: number): boolean {
  return db().prepare("DELETE FROM applications WHERE id = ?").run(id).changes > 0;
}

export function saveAnalysis(id: number, analysis: AiAnalysis) {
  db()
    .prepare("UPDATE applications SET analysis = ? WHERE id = ?")
    .run(JSON.stringify(analysis), id);
}

export function saveCoverLetter(id: number, letter: string) {
  db()
    .prepare("UPDATE applications SET cover_letter = ? WHERE id = ?")
    .run(letter, id);
}

export function getResume(): string {
  const row = db().prepare("SELECT resume FROM profile WHERE id = 1").get() as
    | Row
    | undefined;
  return String(row?.resume ?? "");
}

export function setResume(resume: string) {
  db()
    .prepare("UPDATE profile SET resume = ? WHERE id = 1")
    .run(resume.slice(0, 100_000));
}

function seedIfEmpty(d: DatabaseSync) {
  const { n } = d.prepare("SELECT COUNT(*) AS n FROM applications").get() as {
    n: number;
  };
  if (n > 0) return;
  const day = (offset: number) =>
    new Date(Date.now() - offset * 86_400_000).toISOString();
  const insert = d.prepare(`
    INSERT INTO applications
      (company, role, location, status, salary, applied_at, created_at, updated_at, job_description, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  SAMPLES.forEach(({ company, role, location, status, daysAgo: ago, salary }, i) => {
    const created = day((ago ?? 2) + 1);
    insert.run(
      company,
      role,
      location,
      status,
      salary,
      ago === null ? null : day(ago).slice(0, 10),
      created,
      day(ago === null ? i : Math.max(0, ago - 3)),
      `Sample posting for ${role} at ${company}. Paste the real job description here, then run the AI tools.`,
      "Demo card. Delete it whenever you like.",
    );
  });
}
