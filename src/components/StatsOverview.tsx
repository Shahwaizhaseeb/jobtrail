import { STATUSES, STATUS_LABELS } from "@/lib/schemas";
import { FOLLOW_UP_AFTER_DAYS, type PipelineStats } from "@/lib/stats";
import { STATUS_STYLES } from "./ui";

export default function StatsOverview({ stats }: { stats: PipelineStats }) {
  const { byStatus, total } = stats;
  return (
    <>
      <section className="grid grid-cols-2 gap-4 md:grid-cols-5">
        <Stat label="Tracked" value={total} hint={`${stats.active} active`} />
        <Stat
          label="Submitted"
          value={stats.submitted}
          hint={`${stats.appliedLast7Days} in the last 7 days`}
        />
        <Stat label="Response rate" value={`${stats.responseRate}%`} hint="heard back" />
        <Stat
          label="Interview rate"
          value={`${stats.interviewRate}%`}
          hint={`${byStatus.offer} offer${byStatus.offer === 1 ? "" : "s"}`}
        />
        <Stat
          label="Follow-ups due"
          value={stats.followUpsDue}
          hint={`no reply in ${FOLLOW_UP_AFTER_DAYS}+ days`}
          highlight={stats.followUpsDue > 0}
        />
      </section>

      <section className="mt-4 rounded-xl border border-slate-200 bg-white p-4">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-slate-500">
          <span>Pipeline</span>
          <div className="flex flex-wrap gap-3">
            {STATUSES.map((s) => (
              <span key={s} className="flex items-center gap-1.5">
                <span className={`h-2 w-2 rounded-full ${STATUS_STYLES[s].dot}`} />
                {STATUS_LABELS[s]} {byStatus[s]}
              </span>
            ))}
          </div>
        </div>
        <div className="flex h-2.5 overflow-hidden rounded-full bg-slate-100">
          {total > 0 &&
            STATUSES.map((s) => (
              <div
                key={s}
                className={`${STATUS_STYLES[s].bar} transition-all duration-500`}
                style={{ width: `${(byStatus[s] / total) * 100}%` }}
              />
            ))}
        </div>
      </section>
    </>
  );
}

function Stat({
  label,
  value,
  hint,
  highlight = false,
}: {
  label: string;
  value: number | string;
  hint: string;
  highlight?: boolean;
}) {
  return (
    <div
      className={`rounded-xl border p-4 ${highlight ? "border-amber-200 bg-amber-50" : "border-slate-200 bg-white"}`}
    >
      <p className="text-xs font-medium tracking-wide text-slate-500 uppercase">{label}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums">{value}</p>
      <p className="mt-0.5 text-xs text-slate-400">{hint}</p>
    </div>
  );
}
