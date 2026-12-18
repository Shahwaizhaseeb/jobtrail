"use client";

import { useState } from "react";
import { STATUSES, STATUS_LABELS, type Application, type Status } from "@/lib/schemas";
import { formatAgo, needsFollowUp } from "@/lib/stats";
import { CompanyAvatar, STATUS_STYLES, ScoreBadge } from "./ui";

interface Props {
  apps: Application[];
  loading: boolean;
  now: number;
  onMove: (id: number, status: Status) => void;
  onOpen: (id: number) => void;
}

/** Kanban board with native HTML5 drag-and-drop between status columns. */
export default function Board({ apps, loading, now, onMove, onOpen }: Props) {
  const [dragOver, setDragOver] = useState<Status | null>(null);

  return (
    <section className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
      {STATUSES.map((status) => {
        const items = apps.filter((a) => a.status === status);
        return (
          <div
            key={status}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(status);
            }}
            onDragLeave={() => setDragOver((s) => (s === status ? null : s))}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(null);
              onMove(Number(e.dataTransfer.getData("text/plain")), status);
            }}
            className={`flex min-h-[420px] flex-col rounded-xl border border-t-4 border-slate-200 ${STATUS_STYLES[status].column} bg-slate-100/60 p-2 transition-colors ${
              dragOver === status ? "bg-indigo-50 ring-2 ring-indigo-200" : ""
            }`}
          >
            <div className="flex items-center justify-between px-2 py-1.5">
              <h2 className="text-sm font-semibold text-slate-700">{STATUS_LABELS[status]}</h2>
              <span className="rounded-full bg-white px-2 text-xs font-medium text-slate-500">
                {items.length}
              </span>
            </div>
            <div className="flex flex-1 flex-col gap-2">
              {loading &&
                [0, 1].map((i) => (
                  <div key={i} className="h-20 animate-pulse rounded-lg bg-white/70" />
                ))}
              {items.map((app) => (
                <Card key={app.id} app={app} now={now} onOpen={() => onOpen(app.id)} />
              ))}
              {!loading && items.length === 0 && (
                <p className="px-2 py-6 text-center text-xs text-slate-400">Drop cards here</p>
              )}
            </div>
          </div>
        );
      })}
    </section>
  );
}

function Card({ app, now, onOpen }: { app: Application; now: number; onOpen: () => void }) {
  const followUp = needsFollowUp(app, now);
  return (
    <button
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData("text/plain", String(app.id));
        e.dataTransfer.effectAllowed = "move";
      }}
      onClick={onOpen}
      className="group cursor-grab rounded-lg border border-slate-200 bg-white p-3 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md active:cursor-grabbing"
    >
      <div className="flex items-start gap-2.5">
        <CompanyAvatar name={app.company} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-slate-900">{app.role}</p>
          <p className="truncate text-xs text-slate-500">{app.company}</p>
        </div>
      </div>
      <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
        {app.location && <span className="truncate">{app.location}</span>}
        {app.appliedAt && <span className="text-slate-400">· {formatAgo(app.appliedAt, now)}</span>}
      </div>
      {(app.analysis || app.salary || followUp) && (
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          {followUp && (
            <span
              className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800"
              title="No reply in over a week: a short follow-up email can help"
            >
              Follow up
            </span>
          )}
          {app.analysis && <ScoreBadge score={app.analysis.matchScore} />}
          {app.salary && (
            <span className="truncate text-[11px] font-medium text-slate-600">{app.salary}</span>
          )}
        </div>
      )}
    </button>
  );
}
