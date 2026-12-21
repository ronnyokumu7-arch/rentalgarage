// src/hooks/useLiveQueries.ts
// Keeps a group of cached queries fresh without a manual refresh: they re-check
// every few seconds while the tab is visible, and at once when the user comes
// back to the tab or reconnects. Polling pauses while the tab is hidden.
"use client";

import { useState } from "react";
import { useQueryClient, type QueryKey } from "@tanstack/react-query";

export const LIVE_INTERVAL_MS = 20_000;

/**
 * Applies to every query whose key starts with `prefix`. Runs during render so
 * the defaults are in place before any child query starts.
 */
export function useLiveQueries(prefix: QueryKey, intervalMs: number = LIVE_INTERVAL_MS) {
  const qc = useQueryClient();
  useState(() => {
    qc.setQueryDefaults(prefix, {
      refetchInterval: intervalMs,
      refetchIntervalInBackground: false,
      refetchOnWindowFocus: "always",
      refetchOnReconnect: "always",
    });
    return true;
  });
}
