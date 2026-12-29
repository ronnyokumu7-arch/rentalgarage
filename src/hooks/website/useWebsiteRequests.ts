// src/hooks/website/useWebsiteRequests.ts
// Website → Requests: what customers sent from the agency's website, by status.
"use client";

import { useCallback, useRef, useState } from "react";
import toast from "@/lib/notifications";
import { getApiErrorMessage } from "@/lib/api-error";
import { agencyWebsiteApi, type WebsiteRequest } from "@/lib/api/agencyWebsite";
import type { WebsiteRequestStatus } from "@/lib/status";
import { useLoadOnChange } from "@/hooks/useLoadOnChange";
import { useLiveRefresh } from "@/hooks/useLiveRefresh";

const NO_COUNTS: Record<WebsiteRequestStatus, number> = { new: 0, contacted: 0, booked: 0, closed: 0 };

const DONE: Record<WebsiteRequestStatus, string> = {
  new: "Moved back to New.",
  contacted: "Marked as contacted.",
  booked: "Marked as booked.",
  closed: "Request closed.",
};

export function useWebsiteRequests() {
  const [status, setStatus] = useState<WebsiteRequestStatus>("new");
  const [items, setItems] = useState<WebsiteRequest[]>([]);
  const [counts, setCounts] = useState(NO_COUNTS);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<number | null>(null);

  // Switching filters fires a load per click; only the newest reply may land.
  const latest = useRef(0);
  const load = useCallback(
    async (silent = false) => {
      const request = ++latest.current;
      if (!silent) setLoading(true);
      try {
        const data = await agencyWebsiteApi.requests(status);
        if (request !== latest.current) return;
        setItems(data.items);
        setCounts({ ...NO_COUNTS, ...data.counts });
      } catch (error) {
        if (!silent && request === latest.current)
          toast.error(getApiErrorMessage(error, "Couldn't load website requests."));
      } finally {
        // A silent live refresh can overtake the first load: the newest finisher clears loading.
        if (request === latest.current) setLoading(false);
      }
    },
    [status]
  );

  useLoadOnChange(load);
  useLiveRefresh(load, true, ["website_enquiries"]);

  const move = useCallback(
    async (id: number, next: WebsiteRequestStatus) => {
      setSavingId(id);
      try {
        await agencyWebsiteApi.setRequestStatus(id, next);
        toast.success(DONE[next]);
        await load(true);
        return true;
      } catch (error) {
        toast.error(getApiErrorMessage(error, "Couldn't update the request."));
        return false;
      } finally {
        setSavingId(null);
      }
    },
    [load]
  );

  return { status, setStatus, items, counts, loading, savingId, move };
}
