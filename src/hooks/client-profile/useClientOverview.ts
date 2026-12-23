// src/hooks/client-profile/useClientOverview.ts
// A client's money summary and bookings, for the agency's client page.
"use client";

import { useCallback, useEffect, useState } from "react";
import { clientProfileApi, type ClientSummary } from "@/lib/api/clientProfile";
import type { Booking } from "@/lib/types";
import { useLiveRefresh } from "@/hooks/useLiveRefresh";

export function useClientOverview(clientId: number) {
  const [summary, setSummary] = useState<ClientSummary | null>(null);
  const [summaryFailed, setSummaryFailed] = useState(false);
  const [bookings, setBookings] = useState<Booking[] | null>(null);

  // `silent` re-reads (live changes) keep what is shown if they fail.
  const reload = useCallback(
    (silent = false) => {
      clientProfileApi
        .summary(clientId)
        .then((s) => {
          setSummary(s);
          setSummaryFailed(false);
        })
        .catch(() => {
          if (!silent) setSummaryFailed(true);
        });
      clientProfileApi
        .bookings(clientId)
        .then(setBookings)
        .catch(() => {
          if (!silent) setBookings([]);
        });
    },
    [clientId]
  );

  useEffect(() => {
    reload();
  }, [reload]);

  useLiveRefresh(reload, true, ["bookings", "invoices", "payments", "clients"]);

  return { summary, summaryFailed, bookings, reload: () => reload(true) };
}
