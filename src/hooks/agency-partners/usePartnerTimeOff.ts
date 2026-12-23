// src/hooks/agency-partners/usePartnerTimeOff.ts
// The partner's time-off requests. Refreshed after any partner action (same key prefix).
"use client";

import { useQuery } from "@tanstack/react-query";
import { agencyPartnersApi } from "@/lib/api/agencyPartners";
import { agencyPartnerKeys, useAgencyPartnerScope } from "@/hooks/agency-partners/agencyPartnerKeys";
import { todayInNairobi } from "@/lib/agency-partners/format";
import type { PartnerTimeOff } from "@/lib/agency-partners/types";

/** Waiting for an answer first, then upcoming approved days, then the rest (already newest first). */
function arrange(rows: PartnerTimeOff[]): PartnerTimeOff[] {
  const today = todayInNairobi();
  const rank = (r: PartnerTimeOff) =>
    r.status === "pending" ? 0 : r.status === "approved" && r.ends_on >= today ? 1 : 2;
  return [...rows].sort((a, b) => rank(a) - rank(b));
}

export function usePartnerTimeOff(partnerId: number) {
  const { scope, isAdmin } = useAgencyPartnerScope();
  const query = useQuery({
    queryKey: agencyPartnerKeys.timeOff(scope, partnerId),
    queryFn: () => agencyPartnersApi.timeOff(partnerId),
    enabled: isAdmin && Number.isFinite(partnerId),
    select: arrange,
  });
  const requests = query.data ?? [];
  return {
    requests,
    waiting: requests.filter((r) => r.status === "pending").length,
    loading: query.isPending,
    failed: query.isError,
    retry: () => void query.refetch(),
  };
}
