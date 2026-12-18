"use client";

import { useState, type FormEvent } from "react";
import { api } from "@/lib/api";
import type { CreateApplicationInput } from "@/lib/schemas";
import { Button, ErrorText, Modal, inputClass } from "../ui";

interface Props {
  onClose: () => void;
  /** Opens the review form, prefilled when the AI extracted something. */
  onContinue: (draft: Partial<CreateApplicationInput>) => void;
}

/** Paste a posting (or a link) and let Claude fill in the form. */
export default function ImportModal({ onClose, onContinue }: Props) {
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const isLink = /^https?:\/\/\S+$/i.test(input.trim());

  async function extract(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const job = await api.ai.importJob(input);
      onContinue({
        company: job.company,
        role: job.role,
        location: job.location,
        salary: job.salary,
        url: job.url,
        jobDescription: job.jobDescription,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't read that posting");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      title="Add an application"
      description="Paste a job posting, or a link to one. Claude fills in the company, role, location, salary and a cleaned-up description for you to review."
      onClose={onClose}
      size="lg"
    >
      <form onSubmit={extract} className="space-y-3">
        <textarea
          autoFocus
          value={input}
          onChange={(e) => setInput(e.target.value)}
          rows={12}
          placeholder={
            "https://jobs.example.com/software-engineer\n\n…or paste the whole posting here"
          }
          className={`${inputClass} font-mono text-xs leading-relaxed`}
        />
        {isLink && (
          <p className="text-xs text-slate-500">
            Some job boards (like LinkedIn) block automated reading. If the link fails, paste the
            text.
          </p>
        )}
        <ErrorText>{error}</ErrorText>
        <div className="flex items-center justify-between gap-2 pt-1">
          <Button variant="ghost" onClick={() => onContinue({})}>
            Fill in manually instead
          </Button>
          <Button type="submit" busy={busy} disabled={input.trim().length < 20}>
            {busy ? "Reading posting…" : "✨ Extract details"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
