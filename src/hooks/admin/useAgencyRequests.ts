// src/hooks/admin/useAgencyRequests.ts
// Super-admin: demo requests from the landing site, by status, plus reject / reopen.
// Approving happens on the Create agency form (it links the new agency itself).
"use client";

import { useCallback, useRef, useState } from "react";
import toast from "@/lib/notifications";
import { agencyRequestsApi, type AgencyRequest } from "@/lib/api/agencyRequests";
import type { AgencyRequestStatus } from "@/lib/status";
import { useLoadOnChange } from "@/hooks/useLoadOnChange";
import { useLiveRefresh } from "@/hooks/useLiveRefresh";

const NO_COUNTS: Record<AgencyRequestStatus, number> = { new: 0, approved: 0, rejected: 0 };

function errorText(error: any, fallback: string): string {
  const detail = error?.response?.data?.detail ?? error?.response?.data?.message;
  return typeof detail === "string" ? detail : fallback;
}

export function useAgencyRequests() {
  const [status, setStatus] = useState<AgencyRequestStatus>("new");
  const [items, setItems] = useState<AgencyRequest[]>([]);
  const [counts, setCounts] = useState(NO_COUNTS);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<number | null>(null);

  // Switching tabs fires a load per click; only the newest reply may land.
  const latest = useRef(0);
  const load = useCallback(
    async (silent = false) => {
      const request = ++latest.current;
      if (!silent) setLoading(true);
      try {
        const data = await agencyRequestsApi.list(status);
        if (request !== latest.current) return;
        setItems(data.items);
        setCounts({ ...NO_COUNTS, ...data.counts });
      } catch (error) {
        if (!silent && request === latest.current) toast.error(errorText(error, "Couldn't load agency requests."));
      } finally {
        if (!silent && request === latest.current) setLoading(false);
      }
    },
    [status]
  );

  useLoadOnChange(load);
  useLiveRefresh(load, true, ["agency_requests"]);

  const review = useCallback(
    async (id: number, next: AgencyRequestStatus, note?: string | null) => {
      setSavingId(id);
      try {
        await agencyRequestsApi.review(id, { status: next, review_note: note });
        toast.success(next === "rejected" ? "Request rejected. They weren't told." : "Request moved back to New.");
        await load(true);
        return true;
      } catch (error) {
        toast.error(errorText(error, "Couldn't update the request."));
        return false;
      } finally {
        setSavingId(null);
      }
    },
    [load]
  );

  return { status, setStatus, items, counts, loading, savingId, review, reload: load };
}
