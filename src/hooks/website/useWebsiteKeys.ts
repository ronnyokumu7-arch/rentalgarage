// src/hooks/website/useWebsiteKeys.ts
// Website → Connect: the secret key the agency's website uses. Admins only.
"use client";

import { useCallback, useState } from "react";
import toast from "@/lib/notifications";
import { getApiErrorMessage } from "@/lib/api-error";
import { agencyWebsiteApi, type WebsiteKey } from "@/lib/api/agencyWebsite";
import { useLoadOnChange } from "@/hooks/useLoadOnChange";

export function useWebsiteKeys(enabled: boolean) {
  const [keys, setKeys] = useState<WebsiteKey[]>([]);
  const [loading, setLoading] = useState(enabled);
  const [busy, setBusy] = useState(false);
  /** The full key, shown once right after it is made. */
  const [freshKey, setFreshKey] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!enabled) return;
    setLoading(true);
    try {
      setKeys(await agencyWebsiteApi.keys());
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Couldn't load your website keys."));
    } finally {
      setLoading(false);
    }
  }, [enabled]);

  useLoadOnChange(load);

  const create = useCallback(
    async (label?: string) => {
      setBusy(true);
      try {
        const made = await agencyWebsiteApi.createKey(label);
        setFreshKey(made.key);
        await load();
        return true;
      } catch (error) {
        toast.error(getApiErrorMessage(error, "Couldn't make a website key."));
        return false;
      } finally {
        setBusy(false);
      }
    },
    [load]
  );

  const revoke = useCallback(
    async (id: number) => {
      setBusy(true);
      try {
        await agencyWebsiteApi.revokeKey(id);
        toast.success("Key turned off. A website using it stops showing your cars.");
        await load();
        return true;
      } catch (error) {
        toast.error(getApiErrorMessage(error, "Couldn't turn the key off."));
        return false;
      } finally {
        setBusy(false);
      }
    },
    [load]
  );

  return { keys, loading, busy, freshKey, clearFreshKey: () => setFreshKey(null), create, revoke };
}
