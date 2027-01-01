// src/hooks/fleet/useCarShareLink.ts
// A car's share link while the share panel is open: the link (made the first
// time it's opened), "Ask for price", and "New link".
"use client";

import { useCallback, useEffect, useState } from "react";
import { carShareApi, type ShareLink } from "@/lib/api/carShare";
import { errorToastShown } from "@/lib/api-client";
import { getApiErrorMessage } from "@/lib/api-error";
import toast from "@/lib/notifications";

function report(err: unknown) {
  if (!errorToastShown(err)) toast.error(getApiErrorMessage(err));
}

export function useCarShareLink(vehicleId: number | null) {
  const [link, setLink] = useState<ShareLink | null>(null);
  const [blocked, setBlocked] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (vehicleId === null) return;
    let cancelled = false;
    setLoading(true);
    setLink(null);
    setBlocked(null);
    (async () => {
      try {
        const state = await carShareApi.get(vehicleId);
        if (cancelled) return;
        if (state.blocked_reason) {
          setBlocked(state.blocked_reason);
          return;
        }
        const live = state.link ?? (await carShareApi.create(vehicleId));
        if (!cancelled) setLink(live);
      } catch (err) {
        if (!cancelled) report(err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [vehicleId]);

  const run = useCallback(
    async (work: () => Promise<ShareLink>, done?: string) => {
      if (vehicleId === null || busy) return;
      setBusy(true);
      try {
        setLink(await work());
        if (done) toast.success(done);
      } catch (err) {
        report(err);
      } finally {
        setBusy(false);
      }
    },
    [busy, vehicleId]
  );

  const setHidePrice = (hide: boolean) => vehicleId !== null && run(() => carShareApi.setHidePrice(vehicleId, hide));
  const renew = () =>
    vehicleId !== null && run(() => carShareApi.renew(vehicleId), "New link made. The old one no longer works.");

  return { link, blocked, loading, busy, setHidePrice, renew };
}
