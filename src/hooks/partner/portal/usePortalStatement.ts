// src/hooks/partner/portal/usePortalStatement.ts
// One payout cycle's statement: null cycle start means the current cycle.
"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { partnerPortalApi } from "@/lib/api/partnerPortal";
import { portalKeys, usePortalScope } from "./portalKeys";

export function usePortalStatement(cycleStart: string | null, enabled = true) {
  const { scope, ready } = usePortalScope();
  return useQuery({
    queryKey: portalKeys.statement(scope, cycleStart),
    queryFn: () => partnerPortalApi.statement(cycleStart ?? undefined),
    enabled: enabled && ready,
    placeholderData: keepPreviousData,
  });
}
