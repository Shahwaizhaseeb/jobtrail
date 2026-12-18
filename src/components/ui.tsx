"use client";

import { useEffect, useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import type { Status } from "@/lib/schemas";

export const STATUS_STYLES: Record<
  Status,
  { dot: string; chip: string; bar: string; column: string }
> = {
  wishlist: {
    dot: "bg-slate-400",
    chip: "bg-slate-100 text-slate-700",
    bar: "bg-slate-300",
    column: "border-t-slate-400",
  },
  applied: {
    dot: "bg-sky-500",
    chip: "bg-sky-50 text-sky-700",
    bar: "bg-sky-500",
    column: "border-t-sky-500",
  },
  interview: {
    dot: "bg-amber-500",
    chip: "bg-amber-50 text-amber-700",
    bar: "bg-amber-500",
    column: "border-t-amber-500",
  },
  offer: {
    dot: "bg-emerald-500",
    chip: "bg-emerald-50 text-emerald-700",
    bar: "bg-emerald-500",
    column: "border-t-emerald-500",
  },
  rejected: {
    dot: "bg-rose-400",
    chip: "bg-rose-50 text-rose-700",
    bar: "bg-rose-400",
    column: "border-t-rose-400",
  },
};

const BUTTON_VARIANTS = {
  primary: "bg-indigo-600 text-white shadow-sm hover:bg-indigo-500",
  secondary: "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50",
  soft: "border border-indigo-200 bg-white text-indigo-700 hover:bg-indigo-50",
  ghost: "text-slate-600 hover:bg-slate-100",
  danger: "text-rose-600 hover:bg-rose-50",
  dangerSolid: "bg-rose-600 text-white hover:bg-rose-500",
} as const;

export function Button({
  variant = "primary",
  busy = false,
  className = "",
  children,
  disabled,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: keyof typeof BUTTON_VARIANTS;
  busy?: boolean;
}) {
  return (
    <button
      type="button"
      disabled={disabled || busy}
      className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${BUTTON_VARIANTS[variant]} ${className}`}
      {...props}
    >
      {busy && <Spinner />}
      {children}
    </button>
  );
}

export const inputClass =
  "w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 disabled:bg-slate-50 disabled:text-slate-600";

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-slate-600">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-slate-400">{hint}</span>}
    </label>
  );
}

/** Centered dialog with a backdrop; closes on Escape or backdrop click. */
export function Modal({
  title,
  description,
  onClose,
  size = "md",
  children,
}: {
  title: string;
  description?: ReactNode;
  onClose: () => void;
  size?: "sm" | "md" | "lg";
  children: ReactNode;
}) {
  useEscape(onClose);
  const width = { sm: "max-w-sm", md: "max-w-xl", lg: "max-w-2xl" }[size];
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-[2px]" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`relative w-full ${width} rounded-2xl bg-white p-6 shadow-2xl`}
      >
        <h2 className="text-lg font-semibold">{title}</h2>
        {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
        <div className="mt-4">{children}</div>
      </div>
    </div>
  );
}

export function useEscape(onEscape: () => void) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onEscape();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onEscape]);
}

export function ErrorText({ children }: { children: ReactNode }) {
  return children ? (
    <p role="alert" className="text-sm text-rose-600">
      {children}
    </p>
  ) : null;
}

const AVATAR_COLORS = [
  "bg-indigo-100 text-indigo-700",
  "bg-pink-100 text-pink-700",
  "bg-teal-100 text-teal-700",
  "bg-orange-100 text-orange-700",
  "bg-violet-100 text-violet-700",
  "bg-lime-100 text-lime-700",
];

export function CompanyAvatar({ name, size = "md" }: { name: string; size?: "md" | "lg" }) {
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  const color = AVATAR_COLORS[hash % AVATAR_COLORS.length];
  const dims = size === "lg" ? "h-11 w-11 text-lg" : "h-8 w-8 text-sm";
  return (
    <div
      className={`${dims} ${color} flex shrink-0 items-center justify-center rounded-lg font-semibold`}
      aria-hidden
    >
      {name.trim().charAt(0).toUpperCase() || "?"}
    </div>
  );
}

const scoreTone = (score: number) => (score >= 75 ? "good" : score >= 50 ? "ok" : "low");

export function ScoreBadge({ score }: { score: number }) {
  const color = {
    good: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    ok: "bg-amber-50 text-amber-700 ring-amber-200",
    low: "bg-rose-50 text-rose-700 ring-rose-200",
  }[scoreTone(score)];
  return (
    <span
      className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${color}`}
      title="AI match score"
    >
      {score}% match
    </span>
  );
}

export function ScoreRing({ score }: { score: number }) {
  const r = 34;
  const c = 2 * Math.PI * r;
  const color = { good: "#10b981", ok: "#f59e0b", low: "#f43f5e" }[scoreTone(score)];
  return (
    <svg
      width="88"
      height="88"
      viewBox="0 0 88 88"
      className="shrink-0"
      role="img"
      aria-label={`${score}% match`}
    >
      <circle cx="44" cy="44" r={r} fill="none" stroke="#e2e8f0" strokeWidth="8" />
      <circle
        cx="44"
        cy="44"
        r={r}
        fill="none"
        stroke={color}
        strokeWidth="8"
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - score / 100)}
        transform="rotate(-90 44 44)"
        style={{ transition: "stroke-dashoffset 600ms ease" }}
      />
      <text x="44" y="49" textAnchor="middle" className="fill-slate-900 text-lg font-bold">
        {score}%
      </text>
    </svg>
  );
}

export function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }}
      className="shrink-0 rounded-md px-2 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-800"
    >
      {copied ? "Copied ✓" : label}
    </button>
  );
}

export function Spinner() {
  return (
    <span
      className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
      aria-hidden
    />
  );
}
