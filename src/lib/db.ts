import "server-only";
import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
import {
  AiAnalysisSchema,
  StatusSchema,
  type AiAnalysis,
  type Application,
  type ApplicationFields,
  type UpdateApplicationInput,
} from "./schemas";

const SCHEMA = `
  PRAGMA journal_mode = WAL;
  CREATE TABLE IF NOT EXISTS applications (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    company         TEXT NOT NULL,
    role            TEXT NOT NULL,
    location        TEXT NOT NULL DEFAULT '',
    url             TEXT NOT NULL DEFAULT '',
    salary          TEXT NOT NULL DEFAULT '',
    status          TEXT NOT NULL DEFAULT 'wishlist',
    job_description TEXT NOT NULL DEFAULT '',
    notes           TEXT NOT NULL DEFAULT '',
    applied_at      TEXT,
    created_at      TEXT NOT NULL,
    updated_at      TEXT NOT NULL,
    analysis        TEXT,
    cover_letter    TEXT
  );
  CREATE TABLE IF NOT EXISTS profile (
    id     INTEGER PRIMARY KEY CHECK (id = 1),
    resume TEXT NOT NULL DEFAULT ''
  );
  INSERT OR IGNORE INTO profile (id, resume) VALUES (1, '');
`;

/** Maps API field names to SQL columns. Also the allow-list for dynamic UPDATEs. */
const COLUMNS: Record<keyof ApplicationFields, string> = {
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

// One connection per process; survives Next.js dev hot reloads.
const store = globalThis as unknown as { __jobtrailDb?: DatabaseSync };

function db(): DatabaseSync {
  if (!store.__jobtrailDb) {
    // On Railway, DATA_DIR is the mounted volume so data survives redeploys.
    const dir = process.env.DATA_DIR || path.join(process.cwd(), "data");
    fs.mkdirSync(dir, { recursive: true });
    const conn = new DatabaseSync(path.join(dir, "jobtrail.db"));
    conn.exec(SCHEMA);
    store.__jobtrailDb = conn;
  }
  return store.__jobtrailDb;
}

/** Test helper: closes the connection so the next call reopens (e.g. in a new DATA_DIR). */
export function closeDb() {
  store.__jobtrailDb?.close();
  store.__jobtrailDb = undefined;
}

type Row = Record<string, SQLInputValue>;

function parseAnalysis(raw: SQLInputValue): AiAnalysis | null {
  if (typeof raw !== "string") return null;
  const parsed = AiAnalysisSchema.safeParse(JSON.parse(raw));
  return parsed.success ? parsed.data : null;
}

function toApplication(r: Row): Application {
  const status = StatusSchema.safeParse(r.status);
  return {
    id: Number(r.id),
    company: String(r.company),
    role: String(r.role),
    location: String(r.location ?? ""),
    url: String(r.url ?? ""),
    salary: String(r.salary ?? ""),
    status: status.success ? status.data : "wishlist",
    jobDescription: String(r.job_description ?? ""),
    notes: String(r.notes ?? ""),
    appliedAt: r.applied_at ? String(r.applied_at) : null,
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
    analysis: parseAnalysis(r.analysis),
    coverLetter: r.cover_letter ? String(r.cover_letter) : null,
  };
}

const today = () => new Date().toISOString().slice(0, 10);

export function listApplications(): Application[] {
  const rows = db().prepare("SELECT * FROM applications ORDER BY updated_at DESC").all() as Row[];
  return rows.map(toApplication);
}

export function getApplication(id: number): Application | null {
  const row = db().prepare("SELECT * FROM applications WHERE id = ?").get(id) as Row | undefined;
  return row ? toApplication(row) : null;
}

export function createApplication(input: ApplicationFields): Application {
  const data = { ...input };
  if (data.status !== "wishlist" && !data.appliedAt) data.appliedAt = today();
  const now = new Date().toISOString();
  const keys = Object.keys(COLUMNS) as (keyof ApplicationFields)[];
  const cols = [...keys.map((k) => COLUMNS[k]), "created_at", "updated_at"];
  const { lastInsertRowid } = db()
    .prepare(
      `INSERT INTO applications (${cols.join(", ")}) VALUES (${cols.map(() => "?").join(", ")})`,
    )
    .run(...keys.map((k) => data[k]), now, now);
  return getApplication(Number(lastInsertRowid))!;
}

export function updateApplication(id: number, input: UpdateApplicationInput): Application | null {
  const existing = getApplication(id);
  if (!existing) return null;
  const data = { ...input };
  // Stamp the applied date the first time a card leaves the wishlist.
  if (data.status && data.status !== "wishlist" && !existing.appliedAt && !("appliedAt" in data)) {
    data.appliedAt = today();
  }
  const keys = (Object.keys(data) as (keyof ApplicationFields)[]).filter((k) => k in COLUMNS);
  if (keys.length === 0) return existing;
  const sets = [...keys.map((k) => `${COLUMNS[k]} = ?`), "updated_at = ?"];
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
  db().prepare("UPDATE applications SET cover_letter = ? WHERE id = ?").run(letter, id);
}

export function getResume(): string {
  const row = db().prepare("SELECT resume FROM profile WHERE id = 1").get() as Row | undefined;
  return String(row?.resume ?? "");
}

export function setResume(resume: string) {
  db().prepare("UPDATE profile SET resume = ? WHERE id = 1").run(resume);
}
