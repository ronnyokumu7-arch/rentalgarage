// src/hooks/website/useWebsiteListing.ts
// Website → Cars: which cars customers can see, and why the others are hidden.
"use client";

import { useCallback, useState } from "react";
import toast from "@/lib/notifications";
import { agencyWebsiteApi, type ListingCheck } from "@/lib/api/agencyWebsite";
import { useLoadOnChange } from "@/hooks/useLoadOnChange";
import { useLiveRefresh } from "@/hooks/useLiveRefresh";

export function useWebsiteListing() {
  const [data, setData] = useState<ListingCheck | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      setData(await agencyWebsiteApi.listing());
    } catch {
      if (!silent) toast.error("Couldn't check which cars are on your website.");
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useLoadOnChange(load);
  // A car edited anywhere (insurance renewed, seats added) moves at once.
  useLiveRefresh(load, true, ["vehicles"]);

  return { data, loading };
}
