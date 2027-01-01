// src/hooks/fleet/useCatalogueLink.ts
// The agency's catalogue link while the share panel is open: made the first
// time, and "New link" (the old one stops working).
"use client";

import { useEffect, useState } from "react";
import { carCatalogueApi, type CatalogueLink } from "@/lib/api/carShare";
import { errorToastShown } from "@/lib/api-client";
import { getApiErrorMessage } from "@/lib/api-error";
import toast from "@/lib/notifications";

function report(err: unknown) {
  if (!errorToastShown(err)) toast.error(getApiErrorMessage(err));
}

export function useCatalogueLink(open: boolean) {
  const [link, setLink] = useState<CatalogueLink | null>(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoading(true);
    carCatalogueApi
      .getOrMake()
      .then((l) => !cancelled && setLink(l))
      .catch((err) => !cancelled && report(err))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [open]);

  const renew = async () => {
    if (busy) return;
    setBusy(true);
    try {
      setLink(await carCatalogueApi.renew());
      toast.success("New link made. The old one no longer works.");
    } catch (err) {
      report(err);
    } finally {
      setBusy(false);
    }
  };

  return { link, loading, busy, renew };
}
