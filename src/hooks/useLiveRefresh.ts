"use client";

import { useEffect, useCallback } from "react";

/**
 * Reusable hook that adds focus + visibility listeners to trigger refetch.
 * Covers: cross-tab changes, browser tab switching, window focus regain.
 * An optional interval keeps long-lived pages current while visible.
 * 
 * @param refetch - Function to call when the app regains focus/visibility
 * @param enabled - Whether to enable the listeners (default: true)
 * @param intervalMs - Optional visible-page polling interval
 */
export function useLiveRefresh(
  refetch: () => void | Promise<void>,
  enabled = true,
  intervalMs?: number,
) {
  const handleFocus = useCallback(() => {
    if (enabled) {
      refetch();
    }
  }, [refetch, enabled]);

  const handleVisibilityChange = useCallback(() => {
    if (enabled && document.visibilityState === "visible") {
      refetch();
    }
  }, [refetch, enabled]);

  useEffect(() => {
    if (!enabled) return;

    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    const intervalId = intervalMs && intervalMs > 0
      ? window.setInterval(() => {
          if (document.visibilityState === "visible") {
            void refetch();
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
