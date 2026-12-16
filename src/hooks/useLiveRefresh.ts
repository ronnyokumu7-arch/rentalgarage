"use client";

import { useEffect, useCallback } from "react";

/**
 * Reusable hook that adds focus + visibility listeners to trigger refetch.
 * Covers: cross-tab changes, browser tab switching, window focus regain.
 * An optional interval keeps long-lived pages current while visible.
 * 
 * ✅ SILENT MODE: Passes `true` to the refetch function so it knows to
 * skip the global loading spinner (e.g., fetchBookings(silent = true)).
 * 
 * @param refetch - Function to call. Should accept a `silent?: boolean` argument.
 * @param enabled - Whether to enable the listeners (default: true)
 * @param intervalMs - Optional visible-page polling interval
 */
export function useLiveRefresh(
  refetch: (silent?: boolean) => void | Promise<void>,
  enabled = true,
  intervalMs?: number,
) {
  const handleFocus = useCallback(() => {
    if (enabled) {
      refetch(true); // ✅ Trigger silent refresh
    }
  }, [refetch, enabled]);

  const handleVisibilityChange = useCallback(() => {
    if (enabled && document.visibilityState === "visible") {
      refetch(true); // ✅ Trigger silent refresh
    }
  }, [refetch, enabled]);

  useEffect(() => {
    if (!enabled) return;

    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    const intervalId = intervalMs && intervalMs > 0
      ? window.setInterval(() => {
          if (document.visibilityState === "visible") {
            void refetch(true); // ✅ Trigger silent refresh
          }
        }, intervalMs)
      : undefined;

    return () => {
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      if (intervalId !== undefined) window.clearInterval(intervalId);
    };
  }, [handleFocus, handleVisibilityChange, enabled, intervalMs, refetch]);
}
