"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Button, ErrorText, Modal, inputClass } from "../ui";

export default function ResumeModal({ onClose }: { onClose: () => void }) {
  const [resume, setResume] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    api.resume
      .get()
      .then((r) => setResume(r.resume))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  async function save() {
    setSaving(true);
    try {
      await api.resume.save(resume);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save");
      setSaving(false);
    }
  }

  return (
    <Modal
      title="My resume"
      description="Paste your resume as plain text. It's stored in your own database and sent to Claude only when you run the AI assistant."
      onClose={onClose}
      size="lg"
    >
      <textarea
        value={resume}
        onChange={(e) => setResume(e.target.value)}
        disabled={loading}
        rows={18}
        aria-label="Resume text"
        placeholder={"Jane Doe — Software Engineer\n\nEXPERIENCE\n• Built …"}
        className={`${inputClass} font-mono text-xs leading-relaxed`}
      />
      <div className="mt-3">
        <ErrorText>{error}</ErrorText>
      </div>
      <div className="mt-4 flex justify-end gap-2">
        <Button variant="ghost" onClick={onClose}>
          Cancel
        </Button>
        <Button onClick={save} busy={saving} disabled={loading}>
          Save resume
        </Button>
      </div>
    </Modal>
  );
}
