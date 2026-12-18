"use client";

import { Button } from "./ui";

interface Props {
  query: string;
  onQuery: (q: string) => void;
  ready: boolean;
  demo: boolean;
  canSignOut: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
  onResume: () => void;
  onAdd: () => void;
}

export default function Header(props: Props) {
  const { query, onQuery, ready, demo, canSignOut } = props;
  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/80 backdrop-blur">
      <div className="mx-auto flex max-w-[1400px] items-center gap-4 px-6 py-3">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-sm font-bold text-white">
            JT
          </div>
          <span className="text-lg font-semibold tracking-tight">JobTrail</span>
        </div>
        <input
          type="search"
          value={query}
          onChange={(e) => onQuery(e.target.value)}
          placeholder="Search company, role, location…"
          aria-label="Search applications"
          className="ml-4 w-full max-w-sm min-w-0 flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-100"
        />
        <div className="ml-auto flex shrink-0 items-center gap-2">
          {!ready ? null : demo ? (
            <Button onClick={props.onSignIn}>Sign in</Button>
          ) : (
            <>
              {canSignOut && (
                <Button variant="ghost" onClick={props.onSignOut}>
                  Sign out
                </Button>
              )}
              <Button variant="secondary" onClick={props.onResume}>
                My resume
              </Button>
              <Button onClick={props.onAdd}>+ Add application</Button>
            </>
          )}
        </div>
      </div>
      {ready && demo && (
        <div className="border-t border-indigo-100 bg-indigo-50 px-6 py-2 text-center text-sm text-indigo-800">
          You&apos;re viewing a <strong>live demo</strong> with sample data. Drag cards around, then
          open the <strong>Stripe</strong> card&apos;s ✨ AI Assistant tab to see a sample fit
          analysis. Changes aren&apos;t saved.
        </div>
      )}
    </header>
  );
}
