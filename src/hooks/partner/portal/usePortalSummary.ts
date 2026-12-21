// src/hooks/partner/portal/usePortalSummary.ts
"use client";

import { useQuery } from "@tanstack/react-query";
import { partnerPortalApi } from "@/lib/api/partnerPortal";
import { portalKeys, usePortalScope } from "./portalKeys";

export function usePortalSummary() {
  const { scope, ready } = usePortalScope();
  return useQuery({ queryKey: portalKeys.summary(scope), queryFn: partnerPortalApi.summary, enabled: ready });
}
