"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { STATUSES, STATUS_LABELS, type Application, type Status } from "@/lib/types";
import { CompanyAvatar, STATUS_STYLES, ScoreBadge, daysSince } from "./ui";
import ApplicationDrawer from "./ApplicationDrawer";
import ResumeModal from "./ResumeModal";
import SignInModal from "./SignInModal";

export default function Dashboard() {
  const [apps, setApps] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<number | "new" | null>(null);
  const [showResume, setShowResume] = useState(false);
  const [dragOver, setDragOver] = useState<Status | null>(null);
  const [now, setNow] = useState(0);
  const [auth, setAuth] = useState({ owner: false, authEnabled: false });
  const [showSignIn, setShowSignIn] = useState(false);
  const demo = !auth.owner;

  const load = useCallback(async () => {
    const [appsRes, authRes] = await Promise.all([
      fetch("/api/applications"),
      fetch("/api/auth"),
    ]);
    setApps(await appsRes.json());
    setAuth(await authRes.json());
    setNow(Date.now());
    setLoading(false);
  }, []);

  async function signOut() {
    await fetch("/api/auth", { method: "DELETE" });
    setSelected(null);
    load();
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data load
    load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return apps;
    return apps.filter((a) =>
      [a.company, a.role, a.location, a.notes].some((f) => f.toLowerCase().includes(q)),
    );
  }, [apps, query]);

  const stats = useMemo(() => {
    const by = Object.fromEntries(STATUSES.map((s) => [s, 0])) as Record<Status, number>;
    for (const a of apps) by[a.status]++;
    const submitted = apps.length - by.wishlist;
    const responded = by.interview + by.offer + by.rejected;
    const weekAgo = now - 7 * 86_400_000;
    const thisWeek = apps.filter(
      (a) => a.appliedAt && new Date(a.appliedAt).getTime() >= weekAgo,
    ).length;
    return {
      by,
      submitted,
      active: by.applied + by.interview,
      responseRate: submitted ? Math.round((responded / submitted) * 100) : 0,
      interviewRate: submitted
        ? Math.round(((by.interview + by.offer) / submitted) * 100)
        : 0,
      thisWeek,
    };
  }, [apps, now]);

  async function moveTo(id: number, status: Status) {
    const app = apps.find((a) => a.id === id);
    if (!app || app.status === status) return;
    setApps((prev) => prev.map((a) => (a.id === id ? { ...a, status } : a)));
    if (demo) return; // demo board: moves are local only
    const res = await fetch(`/api/applications/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      const updated: Application = await res.json();
      setApps((prev) => prev.map((a) => (a.id === id ? updated : a)));
    } else {
      load();
    }
  }

  function upsert(app: Application) {
    setApps((prev) =>
      prev.some((a) => a.id === app.id)
        ? prev.map((a) => (a.id === app.id ? app : a))
        : [app, ...prev],
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/80 backdrop-blur">
        <div className="mx-auto flex max-w-[1400px] items-center gap-4 px-6 py-3">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-sm font-bold text-white">
              JT
            </div>
            <span className="text-lg font-semibold tracking-tight">JobTrail</span>
          </div>
          <div className="relative ml-4 max-w-sm flex-1">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search company, role, location…"
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-100"
            />
          </div>
          <div className="ml-auto flex items-center gap-2">
            {loading ? null : demo ? (
              <button
                onClick={() => setShowSignIn(true)}
                className="rounded-lg bg-indigo-600 px-3 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-500"
              >
                Sign in
              </button>
            ) : (
              <>
                {auth.authEnabled && (
                  <button
                    onClick={signOut}
                    className="rounded-lg px-3 py-2 text-sm font-medium text-slate-500 hover:bg-slate-100"
                  >
                    Sign out
                  </button>
                )}
                <button
                  onClick={() => setShowResume(true)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  My resume
                </button>
                <button
                  onClick={() => setSelected("new")}
                  className="rounded-lg bg-indigo-600 px-3 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-500"
                >
                  + Add application
                </button>
              </>
            )}
          </div>
        </div>
        {!loading && demo && (
          <div className="border-t border-indigo-100 bg-indigo-50 px-6 py-2 text-center text-sm text-indigo-800">
            You&apos;re viewing a <strong>live demo</strong> with sample data. Drag cards around, then
            open the <strong>Stripe</strong> card&apos;s ✨ AI Assistant tab to see a sample fit analysis.
            Changes aren&apos;t saved.
          </div>
        )}
      </header>

      <main className="mx-auto max-w-[1400px] px-6 py-6">
        <section className="grid grid-cols-2 gap-4 md:grid-cols-5">
          <Stat label="Tracked" value={apps.length} hint={`${stats.by.wishlist} on wishlist`} />
          <Stat label="Submitted" value={stats.submitted} hint={`${stats.thisWeek} in the last 7 days`} />
          <Stat label="Active" value={stats.active} hint="applied or interviewing" />
          <Stat label="Response rate" value={`${stats.responseRate}%`} hint="heard back of submitted" />
          <Stat label="Interview rate" value={`${stats.interviewRate}%`} hint={`${stats.by.offer} offer${stats.by.offer === 1 ? "" : "s"}`} />
        </section>

        <section className="mt-4 rounded-xl border border-slate-200 bg-white p-4">
          <div className="mb-2 flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Pipeline</span>
            <div className="flex gap-3">
              {STATUSES.map((s) => (
                <span key={s} className="flex items-center gap-1.5">
                  <span className={`h-2 w-2 rounded-full ${STATUS_STYLES[s].dot}`} />
                  {STATUS_LABELS[s]} {stats.by[s]}
                </span>
              ))}
            </div>
          </div>
          <div className="flex h-2.5 overflow-hidden rounded-full bg-slate-100">
            {apps.length > 0 &&
              STATUSES.map((s) => (
                <div
                  key={s}
                  className={`${STATUS_STYLES[s].bar} transition-all duration-500`}
                  style={{ width: `${(stats.by[s] / apps.length) * 100}%` }}
                />
              ))}
          </div>
        </section>

        <section className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {STATUSES.map((status) => {
            const items = filtered.filter((a) => a.status === status);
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
                  moveTo(Number(e.dataTransfer.getData("text/plain")), status);
                }}
                className={`flex min-h-[420px] flex-col rounded-xl border border-t-4 border-slate-200 ${STATUS_STYLES[status].column} bg-slate-100/60 p-2 transition-colors ${
                  dragOver === status ? "bg-indigo-50 ring-2 ring-indigo-200" : ""
                }`}
              >
                <div className="flex items-center justify-between px-2 py-1.5">
                  <h2 className="text-sm font-semibold text-slate-700">
                    {STATUS_LABELS[status]}
                  </h2>
                  <span className="rounded-full bg-white px-2 text-xs font-medium text-slate-500">
                    {items.length}
                  </span>
                </div>
                <div className="flex flex-1 flex-col gap-2">
                  {loading &&
                    [0, 1].map((i) => (
                      <div key={i} className="h-20 animate-pulse rounded-lg bg-white/70" />
                    ))}
                  {items.map((a) => (
                    <Card key={a.id} app={a} onOpen={() => setSelected(a.id)} />
                  ))}
                  {!loading && items.length === 0 && (
                    <p className="px-2 py-6 text-center text-xs text-slate-400">
                      Drop cards here
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </section>
      </main>

      {selected !== null && (
        <ApplicationDrawer
          key={String(selected)}
          app={selected === "new" ? null : (apps.find((a) => a.id === selected) ?? null)}
          onClose={() => setSelected(null)}
          onSaved={(app) => {
            upsert(app);
            setSelected(app.id);
          }}
          onDeleted={(id) => {
            setApps((prev) => prev.filter((a) => a.id !== id));
            setSelected(null);
          }}
          onOpenResume={() => setShowResume(true)}
          readOnly={demo}
        />
      )}
      {showResume && <ResumeModal onClose={() => setShowResume(false)} />}
      {showSignIn && (
        <SignInModal
          onClose={() => setShowSignIn(false)}
          onSignedIn={() => {
            setShowSignIn(false);
            setSelected(null);
            load();
          }}
        />
      )}
    </div>
  );
}

function Stat({ label, value, hint }: { label: string; value: number | string; hint: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums">{value}</p>
      <p className="mt-0.5 text-xs text-slate-400">{hint}</p>
    </div>
  );
}

function Card({ app, onOpen }: { app: Application; onOpen: () => void }) {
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
        {app.appliedAt && (
          <span className="text-slate-400">· {daysSince(app.appliedAt)}</span>
        )}
      </div>
      {(app.analysis || app.salary) && (
        <div className="mt-2 flex items-center gap-1.5">
          {app.analysis && <ScoreBadge score={app.analysis.matchScore} />}
          {app.salary && (
            <span className="truncate text-[11px] font-medium text-slate-600">{app.salary}</span>
          )}
        </div>
      )}
    </button>
  );
}
