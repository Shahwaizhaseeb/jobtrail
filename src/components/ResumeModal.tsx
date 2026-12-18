"use client";

import { useEffect, useState } from "react";
import { Spinner } from "./ui";

export default function ResumeModal({ onClose }: { onClose: () => void }) {
  const [resume, setResume] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/profile")
      .then((r) => r.json())
      .then((d) => {
        setResume(d.resume);
        setLoading(false);
      });
  }, []);

  async function save() {
    setSaving(true);
    await fetch("/api/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ resume }),
    });
    setSaving(false);
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-[2px]" onClick={onClose} />
      <div className="relative w-full max-w-2xl rounded-2xl bg-white p-6 shadow-2xl">
        <h2 className="text-lg font-semibold">My resume</h2>
        <p className="mt-1 text-sm text-slate-500">
          Paste your resume as plain text. It stays in your local database and is sent to Claude
          only when you run the AI assistant on an application.
        </p>
        <textarea
          value={resume}
          onChange={(e) => setResume(e.target.value)}
          disabled={loading}
          rows={18}
          placeholder={"Jane Doe — Software Engineer\n\nEXPERIENCE\n• Built …"}
          className="mt-4 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-xs leading-relaxed outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
        />
        <div className="mt-4 flex justify-end gap-2">
          <button
            onClick={onClose}
            className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
          >
            Cancel
          </button>
          <button
            onClick={save}
            disabled={saving || loading}
            className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-60"
          >
            {saving && <Spinner />}
            Save resume
          </button>
        </div>
      </div>
    </div>
  );
}
