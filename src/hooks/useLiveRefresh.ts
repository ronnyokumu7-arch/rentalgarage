"use client";

import { useEffect, useRef } from "react";
import { LIVE_FALLBACK_MS, isLiveConnected, subscribeLiveChange } from "@/lib/live/status";
import { tagsFor } from "@/lib/live/tags";

/** Coming back to the tab within this long doesn't re-read again. */
const FOCUS_COOLDOWN_MS = 15_000;

/**
 * Keeps a hand-written loader current without a manual refresh.
 *
 * It re-reads quietly (passing `silent = true`) when:
 * - the server says something this screen shows has changed (`kinds`, the
 *   live change kinds or key tags it cares about; leave out for "anything"),
 * - the user comes back to the tab,
 * - and once a minute only while the live connection is down.
 *
 * The loader must treat `silent` as "keep what is on screen": no spinner, no
 * reset of forms or open dialogs.
 *
 * @param refetch - Called with `silent = true`.
 * @param enabled - Whether to listen (default: true).
 * @param kinds - What this screen shows, e.g. ["bookings", "invoices"].
 */
export function useLiveRefresh(
  refetch: (silent?: boolean) => void | Promise<void>,
  enabled = true,
  kinds?: readonly string[]
) {
  const refetchRef = useRef(refetch);
  refetchRef.current = refetch;
  const kindsKey = kinds ? kinds.join(",") : "";

  useEffect(() => {
    if (!enabled) return;
    let lastRun = Date.now();
    const run = () => {
      lastRun = Date.now();
      void refetchRef.current(true);
    };

    const wanted = kindsKey ? new Set(kindsKey.split(",")) : null;
    const stopListening = subscribeLiveChange((changed) => {
      if (changed === null || wanted === null) return run();
      const touched = tagsFor(changed);
      if (Array.from(wanted).some((kind) => touched.has(kind))) run();
    });

    const onReturn = () => {
      if (document.visibilityState !== "visible") return;
      if (Date.now() - lastRun < FOCUS_COOLDOWN_MS) return;
      run();
    };
    document.addEventListener("visibilitychange", onReturn);
    window.addEventListener("focus", onReturn);

    const fallback = window.setInterval(() => {
      if (document.visibilityState === "visible" && !isLiveConnected()) run();
    }, LIVE_FALLBACK_MS);

    return () => {
      stopListening();
      document.removeEventListener("visibilitychange", onReturn);
      window.removeEventListener("focus", onReturn);
      window.clearInterval(fallback);
    };
  }, [enabled, kindsKey]);
}
