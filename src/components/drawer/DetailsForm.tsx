"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import { api } from "@/lib/api";
import {
  CreateApplicationSchema,
  STATUSES,
  STATUS_LABELS,
  type Application,
  type CreateApplicationInput,
} from "@/lib/schemas";
import { Button, ErrorText, Field, inputClass } from "../ui";

type FormState = Required<{ [K in keyof CreateApplicationInput]: string }>;

function toForm(source: Partial<CreateApplicationInput> | null): FormState {
  return {
    company: source?.company ?? "",
    role: source?.role ?? "",
    location: source?.location ?? "",
    url: source?.url ?? "",
    salary: source?.salary ?? "",
    status: source?.status ?? "wishlist",
    jobDescription: source?.jobDescription ?? "",
    notes: source?.notes ?? "",
    appliedAt: source?.appliedAt ?? "",
  };
}

interface Props {
  app: Application | null;
  draft?: Partial<CreateApplicationInput>;
  readOnly: boolean;
  onSaved: (app: Application) => void;
  onDeleted: (id: number) => Promise<void>;
}

export default function DetailsForm({ app, draft, readOnly, onSaved, onDeleted }: Props) {
  const [form, setForm] = useState<FormState>(() => toForm(app ?? draft ?? null));
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState("");

  const bind = (key: keyof FormState) => ({
    value: form[key],
    onChange: (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      setForm((f) => ({ ...f, [key]: e.target.value })),
  });

  async function save(e: FormEvent) {
    e.preventDefault();
    // Same schema the server enforces, so errors show instantly.
    const parsed = CreateApplicationSchema.safeParse(form);
    if (!parsed.success) return setError(parsed.error.issues[0].message);
    setSaving(true);
    setError("");
    try {
      onSaved(
        app
          ? await api.applications.update(app.id, parsed.data)
          : await api.applications.create(parsed.data),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save");
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!app) return;
    try {
      await onDeleted(app.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't delete");
    }
  }

  const hasUrl = /^https?:\/\//.test(form.url);

  return (
    <form onSubmit={save} className="px-6 py-5">
      <fieldset disabled={readOnly} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <Field label="Company *">
            <input required className={inputClass} {...bind("company")} />
          </Field>
          <Field label="Role *">
            <input required className={inputClass} {...bind("role")} />
          </Field>
          <Field label="Location">
            <input className={inputClass} {...bind("location")} />
          </Field>
          <Field label="Salary">
            <input placeholder="$120k–$140k" className={inputClass} {...bind("salary")} />
          </Field>
          <Field label="Status">
            <select className={inputClass} {...bind("status")}>
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABELS[s]}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Date applied">
            <input type="date" className={inputClass} {...bind("appliedAt")} />
          </Field>
        </div>
        <Field label="Job posting URL">
          <div className="flex gap-2">
            <input placeholder="https://…" className={inputClass} {...bind("url")} />
            {hasUrl && (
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
          hint="The AI assistant uses this, so paste the full posting."
        >
          <textarea
            rows={10}
            className={`${inputClass} font-mono text-xs leading-relaxed`}
            {...bind("jobDescription")}
          />
        </Field>
        <Field label="Notes">
          <textarea rows={4} className={inputClass} {...bind("notes")} />
        </Field>
      </fieldset>

      <div className="mt-4">
        <ErrorText>{error}</ErrorText>
      </div>

      {readOnly ? (
        <p className="mt-4 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-500">
          Demo data is read-only. Sign in to edit applications.
        </p>
      ) : (
        <div className="mt-6 flex items-center gap-2">
          <Button type="submit" busy={saving}>
            {app ? "Save changes" : "Add application"}
          </Button>
          {app &&
            (confirmDelete ? (
              <div className="ml-auto flex items-center gap-2">
                <span className="text-sm text-slate-600">Delete permanently?</span>
                <Button variant="ghost" onClick={() => setConfirmDelete(false)}>
                  Cancel
                </Button>
                <Button variant="dangerSolid" onClick={remove}>
                  Delete
                </Button>
              </div>
            ) : (
              <Button variant="danger" className="ml-auto" onClick={() => setConfirmDelete(true)}>
                Delete
              </Button>
            ))}
        </div>
      )}
    </form>
  );
}
