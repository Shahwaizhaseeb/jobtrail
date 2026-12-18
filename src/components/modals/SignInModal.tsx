"use client";

import { useState, type FormEvent } from "react";
import { api } from "@/lib/api";
import { Button, ErrorText, Modal, inputClass } from "../ui";

export default function SignInModal({
  onClose,
  onSignedIn,
}: {
  onClose: () => void;
  onSignedIn: () => void;
}) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api.auth.signIn(password);
      onSignedIn();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't sign in");
      setBusy(false);
    }
  }

  return (
    <Modal
      title="Owner sign in"
      description="Sign in to track your own applications and use the AI assistant."
      onClose={onClose}
      size="sm"
    >
      <form onSubmit={submit} className="space-y-3">
        <input
          type="password"
          autoFocus
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Password"
          aria-label="Password"
          autoComplete="current-password"
          className={inputClass}
        />
        <ErrorText>{error}</ErrorText>
        <Button type="submit" busy={busy} disabled={!password} className="w-full">
          Sign in
        </Button>
      </form>
    </Modal>
  );
}
