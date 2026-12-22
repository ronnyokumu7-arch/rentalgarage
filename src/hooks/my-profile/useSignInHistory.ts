// src/hooks/my-profile/useSignInHistory.ts
// Your own recent sign-ins and failed attempts, from any account type.
"use client";

import { useCallback, useEffect, useState } from "react";
import type { SignInEvent } from "@/lib/types";

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/** `load` must be stable (a module function). */
export function useSignInHistory(load: () => Promise<SignInEvent[]>) {
  const [entries, setEntries] = useState<SignInEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      setEntries(await load());
      setFailed(false);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, [load]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const weekAgo = Date.now() - WEEK_MS;
  const failedThisWeek = entries.filter(
    (e) => e.outcome !== "signed_in" && new Date(e.created_at).getTime() > weekAgo,
  ).length;

  return { entries, loading, failed, failedThisWeek, reload };
}

export type SignInHistory = ReturnType<typeof useSignInHistory>;
