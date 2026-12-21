// src/hooks/partner/portal/useCarOffers.ts
// Cars the partner has offered to their agency (all states, newest first).
"use client";

import { useQuery } from "@tanstack/react-query";
import { partnerPortalApi } from "@/lib/api/partnerPortal";
import { portalKeys, usePortalScope } from "./portalKeys";

export function useCarOffers() {
  const { scope, ready } = usePortalScope();
  return useQuery({ queryKey: portalKeys.carOffers(scope), queryFn: partnerPortalApi.carOffers, enabled: ready });
}
