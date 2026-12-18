"use client";

import { useState } from "react";
import { STATUS_LABELS, type Application, type CreateApplicationInput } from "@/lib/schemas";
import { CompanyAvatar, STATUS_STYLES, useEscape } from "../ui";
import AiPanel from "./AiPanel";
import DetailsForm from "./DetailsForm";

interface Props {
  /** The application to edit, or null to create one (optionally prefilled from `draft`). */
  app: Application | null;
  draft?: Partial<CreateApplicationInput>;
  readOnly: boolean;
  onClose: () => void;
  onSaved: (app: Application) => void;
  onDeleted: (id: number) => Promise<void>;
  onOpenResume: () => void;
}

export default function ApplicationDrawer({ app, draft, readOnly, onClose, ...actions }: Props) {
  const [tab, setTab] = useState<"details" | "ai">("details");
  useEscape(onClose);

  return (
    <div className="fixed inset-0 z-40 flex justify-end">
      <div className="absolute inset-0 bg-slate-900/30 backdrop-blur-[2px]" onClick={onClose} />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={app ? `${app.role} at ${app.company}` : "New application"}
        className="relative flex h-full w-full max-w-2xl flex-col bg-white shadow-2xl"
      >
        <div className="flex items-center gap-3 border-b border-slate-200 px-6 py-4">
          {app ? (
            <>
              <CompanyAvatar name={app.company} size="lg" />
              <div className="min-w-0">
                <h2 className="truncate text-lg font-semibold">{app.role}</h2>
                <p className="text-sm text-slate-500">
                  {app.company}
                  <span
                    className={`ml-2 rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_STYLES[app.status].chip}`}
                  >
                    {STATUS_LABELS[app.status]}
                  </span>
                </p>
              </div>
            </>
          ) : (
            <h2 className="text-lg font-semibold">
              {draft?.company ? "Review imported application" : "New application"}
            </h2>
          )}
          <button
            onClick={onClose}
            className="ml-auto rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        {app && (
          <div role="tablist" className="flex gap-1 border-b border-slate-200 px-6">
            {(["details", "ai"] as const).map((t) => (
              <button
                key={t}
                role="tab"
                aria-selected={tab === t}
                onClick={() => setTab(t)}
                className={`-mb-px border-b-2 px-3 py-2.5 text-sm font-medium ${
                  tab === t
                    ? "border-indigo-600 text-indigo-700"
                    : "border-transparent text-slate-500 hover:text-slate-800"
                }`}
              >
                {t === "details" ? "Details" : "✨ AI Assistant"}
              </button>
            ))}
          </div>
        )}

        <div className="flex-1 overflow-y-auto">
          {app && tab === "ai" ? (
            <AiPanel
              app={app}
              readOnly={readOnly}
              onSaved={actions.onSaved}
              onOpenResume={actions.onOpenResume}
            />
          ) : (
            <DetailsForm
              app={app}
              draft={draft}
              readOnly={readOnly}
              onSaved={actions.onSaved}
              onDeleted={actions.onDeleted}
            />
          )}
        </div>
      </aside>
    </div>
  );
}
