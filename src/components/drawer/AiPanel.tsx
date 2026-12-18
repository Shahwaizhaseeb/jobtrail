"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import type { Application } from "@/lib/schemas";
import { Button, CopyButton, ErrorText, ScoreRing, inputClass } from "../ui";

interface Props {
  app: Application;
  readOnly: boolean;
  onSaved: (app: Application) => void;
  onOpenResume: () => void;
}

export default function AiPanel({ app, readOnly, onSaved, onOpenResume }: Props) {
  const [busy, setBusy] = useState<"analyze" | "letter" | null>(null);
  const [error, setError] = useState("");
  const [letter, setLetter] = useState(app.coverLetter ?? "");

  async function analyze() {
    setBusy("analyze");
    setError("");
    try {
      onSaved(await api.ai.analyze(app.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Analysis failed");
    } finally {
      setBusy(null);
    }
  }

  async function draftLetter() {
    setBusy("letter");
    setError("");
    setLetter("");
    try {
      const full = await api.ai.coverLetter(app.id, setLetter);
      onSaved({ ...app, coverLetter: full });
    } catch (err) {
      setLetter(app.coverLetter ?? "");
      setError(err instanceof Error ? err.message : "Couldn't draft the letter");
    } finally {
      setBusy(null);
    }
  }

  const analysis = app.analysis;
  const shortJd = app.jobDescription.trim().length < 50;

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
        {shortJd && !readOnly && (
          <p className="mt-2 text-xs text-amber-700">
            Paste the full job description in the Details tab first for useful results.
          </p>
        )}
        <div className="mt-3 flex flex-wrap gap-2">
          <Button onClick={analyze} busy={busy === "analyze"} disabled={!!busy || readOnly}>
            {analysis ? "Re-run fit analysis" : "Analyze my fit"}
          </Button>
          <Button
            variant="soft"
            onClick={draftLetter}
            busy={busy === "letter"}
            disabled={!!busy || readOnly}
          >
            {letter ? "Redraft cover letter" : "Draft cover letter"}
          </Button>
        </div>
        {busy === "analyze" && (
          <p className="mt-2 text-xs text-slate-500">
            Claude is reading the posting… this can take up to a minute.
          </p>
        )}
        <div className="mt-2">
          <ErrorText>{error}</ErrorText>
        </div>
      </div>

      {analysis && (
        <section className="space-y-5">
          <div className="flex items-center gap-4">
            <ScoreRing score={analysis.matchScore} />
            <div>
              <h3 className="text-sm font-semibold">Match score</h3>
              <p className="mt-1 text-sm text-slate-600">{analysis.summary}</p>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <ChipList
              title="You already have"
              items={analysis.matchedSkills}
              tone="bg-emerald-50 text-emerald-700"
            />
            <ChipList
              title="Gaps to address"
              items={analysis.missingSkills}
              tone="bg-rose-50 text-rose-700"
            />
          </div>
          <div>
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-sm font-semibold">Tailored resume bullets</h3>
              <CopyButton
                text={analysis.tailoredBullets.map((b) => `• ${b}`).join("\n")}
                label="Copy all"
              />
            </div>
            <ul className="space-y-2">
              {analysis.tailoredBullets.map((bullet, i) => (
                <li
                  key={i}
                  className="flex items-start gap-2 rounded-lg border border-slate-200 p-3 text-sm"
                >
                  <span className="mt-0.5 text-indigo-500">•</span>
                  <span className="flex-1">{bullet}</span>
                  <CopyButton text={bullet} />
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="mb-2 text-sm font-semibold">Interview prep</h3>
            <ul className="list-disc space-y-1 pl-5 text-sm text-slate-700">
              {analysis.interviewTips.map((tip, i) => (
                <li key={i}>{tip}</li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {(letter || busy === "letter") && (
        <section>
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-sm font-semibold">
              Cover letter
              {busy === "letter" && (
                <span className="ml-2 text-xs font-normal text-slate-400">writing…</span>
              )}
            </h3>
            {busy !== "letter" && <CopyButton text={letter} />}
          </div>
          <textarea
            value={letter}
            onChange={(e) => setLetter(e.target.value)}
            readOnly={busy === "letter" || readOnly}
            rows={16}
            className={`${inputClass} leading-relaxed`}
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
