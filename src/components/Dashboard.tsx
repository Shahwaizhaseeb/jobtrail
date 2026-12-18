"use client";

import { useMemo, useState } from "react";
import { useBoard } from "@/hooks/useBoard";
import type { CreateApplicationInput } from "@/lib/schemas";
import { computeStats, matchesQuery } from "@/lib/stats";
import Board from "./Board";
import ApplicationDrawer from "./drawer/ApplicationDrawer";
import Header from "./Header";
import ImportModal from "./modals/ImportModal";
import ResumeModal from "./modals/ResumeModal";
import SignInModal from "./modals/SignInModal";
import StatsOverview from "./StatsOverview";
import { Button } from "./ui";

type Drawer =
  { kind: "edit"; id: number } | { kind: "new"; draft: Partial<CreateApplicationInput> };
type Dialog = "import" | "resume" | "signIn" | null;

export default function Dashboard() {
  const board = useBoard();
  const [query, setQuery] = useState("");
  const [drawer, setDrawer] = useState<Drawer | null>(null);
  const [dialog, setDialog] = useState<Dialog>(null);

  const stats = useMemo(() => computeStats(board.apps, board.now), [board.apps, board.now]);
  const visible = useMemo(
    () => board.apps.filter((a) => matchesQuery(a, query)),
    [board.apps, query],
  );
  const editing = drawer?.kind === "edit" ? board.apps.find((a) => a.id === drawer.id) : undefined;
  const isEmpty = !board.loading && !board.demo && board.apps.length === 0;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Header
        query={query}
        onQuery={setQuery}
        ready={!board.loading}
        demo={board.demo}
        canSignOut={board.auth.authEnabled}
        onSignIn={() => setDialog("signIn")}
        onSignOut={() => {
          setDrawer(null);
          board.signOut();
        }}
        onResume={() => setDialog("resume")}
        onAdd={() => setDialog("import")}
      />

      <main className="mx-auto max-w-[1400px] px-6 py-6">
        {board.error && (
          <p role="alert" className="mb-4 rounded-lg bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {board.error}
          </p>
        )}
        <StatsOverview stats={stats} />
        {isEmpty ? (
          <EmptyState onAdd={() => setDialog("import")} onResume={() => setDialog("resume")} />
        ) : (
          <Board
            apps={visible}
            loading={board.loading}
            now={board.now}
            onMove={board.move}
            onOpen={(id) => setDrawer({ kind: "edit", id })}
          />
        )}
      </main>

      {drawer && (
        <ApplicationDrawer
          key={drawer.kind === "edit" ? drawer.id : "new"}
          app={editing ?? null}
          draft={drawer.kind === "new" ? drawer.draft : undefined}
          readOnly={board.demo}
          onClose={() => setDrawer(null)}
          onSaved={(app) => {
            board.upsert(app);
            setDrawer({ kind: "edit", id: app.id });
          }}
          onDeleted={async (id) => {
            await board.remove(id);
            setDrawer(null);
          }}
          onOpenResume={() => setDialog("resume")}
        />
      )}

      {dialog === "import" && (
        <ImportModal
          onClose={() => setDialog(null)}
          onContinue={(draft) => {
            setDialog(null);
            setDrawer({ kind: "new", draft });
          }}
        />
      )}
      {dialog === "resume" && <ResumeModal onClose={() => setDialog(null)} />}
      {dialog === "signIn" && (
        <SignInModal
          onClose={() => setDialog(null)}
          onSignedIn={() => {
            setDialog(null);
            setDrawer(null);
            board.reload();
          }}
        />
      )}
    </div>
  );
}

function EmptyState({ onAdd, onResume }: { onAdd: () => void; onResume: () => void }) {
  return (
    <section className="mt-6 flex flex-col items-center rounded-xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
      <h2 className="text-lg font-semibold">Track your first application</h2>
      <p className="mt-1 max-w-md text-sm text-slate-500">
        Paste a job posting and Claude fills in the details. Add your resume once to get a match
        score, tailored bullets and a cover letter for every job.
      </p>
      <div className="mt-5 flex gap-2">
        <Button onClick={onAdd}>+ Add application</Button>
        <Button variant="secondary" onClick={onResume}>
          Add my resume
        </Button>
      </div>
    </section>
  );
}
