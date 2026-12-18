"use client";

import { useState } from "react";
import type { Status } from "@/lib/types";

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

export function ScoreBadge({ score }: { score: number }) {
  const color =
    score >= 75
      ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
      : score >= 50
        ? "bg-amber-50 text-amber-700 ring-amber-200"
        : "bg-rose-50 text-rose-700 ring-rose-200";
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
  const color = score >= 75 ? "#10b981" : score >= 50 ? "#f59e0b" : "#f43f5e";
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

export function daysSince(date: string | null): string {
  if (!date) return "";
  const days = Math.floor((Date.now() - new Date(date).getTime()) / 86_400_000);
  if (days <= 0) return "today";
  if (days === 1) return "1 day ago";
  if (days < 30) return `${days} days ago`;
  const months = Math.floor(days / 30);
  return months === 1 ? "1 month ago" : `${months} months ago`;
}
