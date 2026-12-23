// src/hooks/partner/portal/usePortalPayoutDetails.ts
"use client";

import { useQuery } from "@tanstack/react-query";
import { partnerPortalApi } from "@/lib/api/partnerPortal";
import type { PortalPayoutDetails } from "@/lib/partner/types";
import { portalKeys, usePortalScope } from "./portalKeys";

export function usePortalPayoutDetails() {
  const { scope, ready } = usePortalScope();
  return useQuery({
    queryKey: portalKeys.payoutDetails(scope),
    queryFn: partnerPortalApi.payoutDetails,
    enabled: ready,
  });
}

/** True once loaded when the agency has no M-Pesa number and no bank account for the partner. */
export const payoutDetailsMissing = (d: PortalPayoutDetails | undefined) =>
  d !== undefined && !d.mpesa_phone && !d.bank_name && !d.bank_account_last4;
