// src/hooks/partner/portal/usePortalPayoutDetails.ts
"use client";

import { useQuery } from "@tanstack/react-query";
import { partnerPortalApi } from "@/lib/api/partnerPortal";
import { portalKeys, usePortalScope } from "./portalKeys";

export function usePortalPayoutDetails() {
  const { scope, ready } = usePortalScope();
  return useQuery({ queryKey: portalKeys.payoutDetails(scope), queryFn: partnerPortalApi.payoutDetails, enabled: ready });
}
