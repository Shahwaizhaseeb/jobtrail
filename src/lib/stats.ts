import { STATUSES, type Application, type Status } from "./schemas";

const DAY_MS = 86_400_000;

/** Applied but silent for this long → nudge the user to follow up. */
export const FOLLOW_UP_AFTER_DAYS = 7;

export function daysBetween(fromIso: string, now: number): number {
  return Math.floor((now - new Date(fromIso).getTime()) / DAY_MS);
}

export function formatAgo(iso: string | null, now: number): string {
  if (!iso) return "";
  const days = daysBetween(iso, now);
  if (days <= 0) return "today";
  if (days === 1) return "1 day ago";
  if (days < 30) return `${days} days ago`;
  const months = Math.floor(days / 30);
  return months === 1 ? "1 month ago" : `${months} months ago`;
}

/** An application in "applied" with no activity for FOLLOW_UP_AFTER_DAYS. */
export function needsFollowUp(app: Application, now: number): boolean {
  if (app.status !== "applied" || !app.appliedAt) return false;
  const lastActivity = Math.max(
    new Date(app.appliedAt).getTime(),
    new Date(app.updatedAt).getTime(),
  );
  return now - lastActivity >= FOLLOW_UP_AFTER_DAYS * DAY_MS;
}

export interface PipelineStats {
  byStatus: Record<Status, number>;
  total: number;
  submitted: number;
  active: number;
  /** % of submitted applications that got any reply (interview, offer or rejection). */
  responseRate: number;
  /** % of submitted applications that reached interview or offer. */
  interviewRate: number;
  appliedLast7Days: number;
  followUpsDue: number;
}

const pct = (part: number, whole: number) => (whole ? Math.round((part / whole) * 100) : 0);

export function computeStats(apps: Application[], now: number): PipelineStats {
  const byStatus = Object.fromEntries(STATUSES.map((s) => [s, 0])) as Record<Status, number>;
  for (const app of apps) byStatus[app.status]++;

  const submitted = apps.length - byStatus.wishlist;
  const weekAgo = now - 7 * DAY_MS;

  return {
    byStatus,
    total: apps.length,
    submitted,
    active: byStatus.applied + byStatus.interview,
    responseRate: pct(byStatus.interview + byStatus.offer + byStatus.rejected, submitted),
    interviewRate: pct(byStatus.interview + byStatus.offer, submitted),
    appliedLast7Days: apps.filter(
      (a) => a.appliedAt !== null && new Date(a.appliedAt).getTime() >= weekAgo,
    ).length,
    followUpsDue: apps.filter((a) => needsFollowUp(a, now)).length,
  };
}

export function matchesQuery(app: Application, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return [app.company, app.role, app.location, app.notes].some((f) => f.toLowerCase().includes(q));
}
