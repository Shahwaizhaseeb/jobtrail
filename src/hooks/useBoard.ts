"use client";

import { useCallback, useEffect, useState } from "react";
import { api, type AuthState } from "@/lib/api";
import type { Application, Status } from "@/lib/schemas";

/**
 * Owns the board's data: applications, auth state and a stable "now" for
 * date math. In demo mode (signed out) moves are kept locally, never sent.
 */
export function useBoard() {
  const [apps, setApps] = useState<Application[]>([]);
  const [auth, setAuth] = useState<AuthState>({ owner: false, authEnabled: false });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [now, setNow] = useState(0);

  const reload = useCallback(async () => {
    try {
      const [list, me] = await Promise.all([api.applications.list(), api.auth.me()]);
      setApps(list);
      setAuth(me);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't load your applications");
    } finally {
      setNow(Date.now());
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data load
    reload();
  }, [reload]);

  const demo = !auth.owner;

  const upsert = useCallback((app: Application) => {
    setApps((prev) =>
      prev.some((a) => a.id === app.id)
        ? prev.map((a) => (a.id === app.id ? app : a))
        : [app, ...prev],
    );
  }, []);

  /** Optimistically moves a card; rolls back by reloading if the server refuses. */
  const move = useCallback(
    async (id: number, status: Status) => {
      const app = apps.find((a) => a.id === id);
      if (!app || app.status === status) return;
      upsert({ ...app, status });
      if (demo) return;
      try {
        upsert(await api.applications.update(id, { status }));
      } catch {
        reload();
      }
    },
    [apps, demo, reload, upsert],
  );

  const remove = useCallback(async (id: number) => {
    await api.applications.remove(id);
    setApps((prev) => prev.filter((a) => a.id !== id));
  }, []);

  const signOut = useCallback(async () => {
    await api.auth.signOut();
    await reload();
  }, [reload]);

  return { apps, auth, demo, loading, error, now, reload, upsert, move, remove, signOut };
}
