"use client";

import { useEffect, useState } from "react";
import { STATUSES, STATUS_LABELS, type Application, type ApplicationInput } from "@/lib/types";
import { CompanyAvatar, CopyButton, STATUS_STYLES, ScoreRing, Spinner } from "./ui";

interface Props {
  app: Application | null;
  onClose: () => void;
  onSaved: (app: Application) => void;
  onDeleted: (id: number) => void;
  onOpenResume: () => void;
  readOnly?: boolean;
}

const EMPTY: ApplicationInput = {
  company: "",
  role: "",
  location: "",
  url: "",
  salary: "",
  status: "wishlist",
  jobDescription: "",
  notes: "",
  appliedAt: null,
};

export default function ApplicationDrawer({
  app,
  onClose,
  onSaved,
  onDeleted,
  onOpenResume,
  readOnly = false,
}: Props) {
  const [tab, setTab] = useState<"details" | "ai">("details");
  const [form, setForm] = useState<ApplicationInput>(app ? { ...app } : EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const set =
    (key: keyof ApplicationInput) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      setForm((f) => ({ ...f, [key]: e.target.value }));

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    const res = await fetch(app ? `/api/applications/${app.id}` : "/api/applications", {
      method: app ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setSaving(false);
    const data = await res.json();
    if (!res.ok) return setError(data.error ?? "Could not save");
    onSaved(data);
  }

  async function remove() {
    if (!app || !confirm(`Delete ${app.role} at ${app.company}?`)) return;
    const res = await fetch(`/api/applications/${app.id}`, { method: "DELETE" });
    if (res.ok) onDeleted(app.id);
  }

  return (
    <div className="fixed inset-0 z-40 flex justify-end">
      <div className="absolute inset-0 bg-slate-900/30 backdrop-blur-[2px]" onClick={onClose} />
      <aside className="relative flex h-full w-full max-w-2xl flex-col bg-white shadow-2xl">
        <div className="flex items-center gap-3 border-b border-slate-200 px-6 py-4">
          {app ? (
            <>
              <CompanyAvatar name={app.company} size="lg" />
              <div className="min-w-0">
                <h2 className="truncate text-lg font-semibold">{app.role}</h2>
                <p className="text-sm text-slate-500">
                  {app.company}
                  <span
                    className={`ml-2 rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_STYLES[app.status].chip}`}
                  >
                    {STATUS_LABELS[app.status]}
                  </span>
                </p>
              </div>
            </>
          ) : (
            <h2 className="text-lg font-semibold">New application</h2>
          )}
          <button
            onClick={onClose}
            className="ml-auto rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        {app && (
          <div className="flex gap-1 border-b border-slate-200 px-6">
            {(["details", "ai"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`-mb-px border-b-2 px-3 py-2.5 text-sm font-medium ${
                  tab === t
                    ? "border-indigo-600 text-indigo-700"
                    : "border-transparent text-slate-500 hover:text-slate-800"
                }`}
              >
                {t === "details" ? "Details" : "✨ AI Assistant"}
              </button>
            ))}
          </div>
        )}

        <div className="flex-1 overflow-y-auto">
          {tab === "details" || !app ? (
            <form onSubmit={save} className="px-6 py-5">
              <fieldset disabled={readOnly} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <Field label="Company *">
                    <input
                      required
                      value={form.company}
                      onChange={set("company")}
                      className={input}
                    />
                  </Field>
                  <Field label="Role *">
                    <input required value={form.role} onChange={set("role")} className={input} />
                  </Field>
                  <Field label="Location">
                    <input value={form.location} onChange={set("location")} className={input} />
                  </Field>
                  <Field label="Salary">
                    <input
                      value={form.salary}
                      onChange={set("salary")}
                      placeholder="$120k–$140k"
                      className={input}
                    />
                  </Field>
                  <Field label="Status">
                    <select value={form.status} onChange={set("status")} className={input}>
                      {STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {STATUS_LABELS[s]}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Date applied">
                    <input
                      type="date"
                      value={form.appliedAt ?? ""}
                      onChange={set("appliedAt")}
                      className={input}
                    />
                  </Field>
                </div>
                <Field label="Job posting URL">
                  <div className="flex gap-2">
                    <input
                      value={form.url}
                      onChange={set("url")}
                      placeholder="https://…"
                      className={input}
                    />
                    {form.url && /^https?:\/\//.test(form.url) && (
                      <a
                        href={form.url}
                        target="_blank"
                        rel="noreferrer"
                        className="shrink-0 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50"
                      >
                        Open ↗
                      </a>
                    )}
                  </div>
                </Field>
                <Field
                  label="Job description"
                  hint="Paste the full posting: the AI assistant uses it."
                >
                  <textarea
                    value={form.jobDescription}
                    onChange={set("jobDescription")}
                    rows={10}
                    className={`${input} font-mono text-xs leading-relaxed`}
                  />
                </Field>
                <Field label="Notes">
                  <textarea value={form.notes} onChange={set("notes")} rows={4} className={input} />
                </Field>
              </fieldset>
              {error && <p className="mt-4 text-sm text-rose-600">{error}</p>}
              {readOnly ? (
                <p className="mt-4 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-500">
                  Demo data is read-only. Sign in to edit applications.
                </p>
              ) : (
                <div className="flex items-center gap-2 pt-6">
                  <button
                    type="submit"
                    disabled={saving}
                    className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-60"
                  >
                    {saving && <Spinner />}
                    {app ? "Save changes" : "Add application"}
                  </button>
                  {app && (
                    <button
                      type="button"
                      onClick={remove}
                      className="ml-auto rounded-lg px-3 py-2 text-sm font-medium text-rose-600 hover:bg-rose-50"
                    >
                      Delete
                    </button>
                  )}
                </div>
              )}
            </form>
          ) : (
            <AiPanel app={app} onSaved={onSaved} onOpenResume={onOpenResume} readOnly={readOnly} />
          )}
        </div>
      </aside>
    </div>
  );
}

const input =
  "w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100";

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-slate-600">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-slate-400">{hint}</span>}
    </label>
  );
}

function AiPanel({
  app,
  onSaved,
  onOpenResume,
  readOnly,
}: {
  app: Application;
  onSaved: (app: Application) => void;
  onOpenResume: () => void;
  readOnly: boolean;
}) {
  const [busy, setBusy] = useState<"analyze" | "letter" | null>(null);
  const [error, setError] = useState("");
  const [letter, setLetter] = useState(app.coverLetter ?? "");

  async function run(kind: "analyze" | "letter") {
    setBusy(kind);
    setError("");
    try {
      const res = await fetch(`/api/ai/${kind === "analyze" ? "analyze" : "cover-letter"}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: app.id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Request failed");
      onSaved(data);
      if (kind === "letter") setLetter(data.coverLetter ?? "");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Request failed");
    } finally {
      setBusy(null);
    }
  }

  const a = app.analysis;
  const noJd = app.jobDescription.trim().length < 50;

  return (
    <div className="space-y-6 px-6 py-5">
      <div className="rounded-xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-white p-4">
        <p className="text-sm text-slate-700">
          Compares your{" "}
          {readOnly ? (
            "saved resume"
          ) : (
            <button onClick={onOpenResume} className="font-medium text-indigo-700 underline">
              saved resume
            </button>
          )}{" "}
          with this job description, then rewrites your bullets for it and drafts a cover letter.
        </p>
        {readOnly && (
          <p className="mt-2 text-xs text-indigo-700">
            Demo mode: below is a saved sample result. Sign in to run the AI on your own resume.
          </p>
        )}
        {noJd && !readOnly && (
          <p className="mt-2 text-xs text-amber-700">
            Paste the full job description in the Details tab first for useful results.
          </p>
        )}
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            onClick={() => run("analyze")}
            disabled={busy !== null || readOnly}
            className="flex items-center gap-2 rounded-lg bg-indigo-600 px-3 py-2 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-60"
          >
            {busy === "analyze" && <Spinner />}
            {a ? "Re-run fit analysis" : "Analyze my fit"}
          </button>
          <button
            onClick={() => run("letter")}
            disabled={busy !== null || readOnly}
            className="flex items-center gap-2 rounded-lg border border-indigo-200 bg-white px-3 py-2 text-sm font-medium text-indigo-700 hover:bg-indigo-50 disabled:opacity-60"
          >
            {busy === "letter" && <Spinner />}
            {letter ? "Redraft cover letter" : "Draft cover letter"}
          </button>
        </div>
        {busy && (
          <p className="mt-2 text-xs text-slate-500">
            Claude is reading the posting… this can take up to a minute.
          </p>
        )}
        {error && <p className="mt-2 text-sm text-rose-600">{error}</p>}
      </div>

      {a && (
        <section className="space-y-5">
          <div className="flex items-center gap-4">
            <ScoreRing score={a.matchScore} />
            <div>
              <h3 className="text-sm font-semibold">Match score</h3>
              <p className="mt-1 text-sm text-slate-600">{a.summary}</p>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <ChipList
              title="You already have"
              items={a.matchedSkills}
              tone="bg-emerald-50 text-emerald-700"
            />
            <ChipList
              title="Gaps to address"
              items={a.missingSkills}
              tone="bg-rose-50 text-rose-700"
            />
          </div>
          <div>
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-sm font-semibold">Tailored resume bullets</h3>
              <CopyButton
                text={a.tailoredBullets.map((b) => `• ${b}`).join("\n")}
                label="Copy all"
              />
            </div>
            <ul className="space-y-2">
              {a.tailoredBullets.map((b, i) => (
                <li
                  key={i}
                  className="flex items-start gap-2 rounded-lg border border-slate-200 p-3 text-sm"
                >
                  <span className="mt-0.5 text-indigo-500">•</span>
                  <span className="flex-1">{b}</span>
                  <CopyButton text={b} />
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="mb-2 text-sm font-semibold">Interview prep</h3>
            <ul className="list-disc space-y-1 pl-5 text-sm text-slate-700">
              {a.interviewTips.map((t, i) => (
                <li key={i}>{t}</li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {letter && (
        <section>
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-sm font-semibold">Cover letter</h3>
            <CopyButton text={letter} />
          </div>
          <textarea
            value={letter}
            onChange={(e) => setLetter(e.target.value)}
            rows={16}
            className={`${input} leading-relaxed`}
          />
        </section>
      )}
    </div>
  );
}

function ChipList({ title, items, tone }: { title: string; items: string[]; tone: string }) {
  return (
    <div>
      <h3 className="mb-2 text-sm font-semibold">{title}</h3>
      <div className="flex flex-wrap gap-1.5">
        {items.length === 0 && <span className="text-xs text-slate-400">None</span>}
        {items.map((s) => (
          <span key={s} className={`rounded-full px-2.5 py-1 text-xs font-medium ${tone}`}>
            {s}
          </span>
        ))}
      </div>
    </div>
  );
}
