// src/hooks/useStatusFromUrl.ts
// Opens a list with its Status filter set from the link, e.g. the Dashboard's
// Needs Attention "See all" goes to /dashboard/fleet?status=service_due. Only
// values the page knows are applied; the person can clear it like any filter.
"use client";

import { useEffect } from "react";
import { useSearchParams } from "next/navigation";

export function useStatusFromUrl(setStatus: (value: string) => void, known: readonly string[]) {
  const status = useSearchParams().get("status");
  useEffect(() => {
    if (status && known.includes(status)) setStatus(status);
    // `known` is a constant list per page; re-run only when the link changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);
}
