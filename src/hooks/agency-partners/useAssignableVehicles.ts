// src/hooks/agency-partners/useAssignableVehicles.ts
// The agency's cars that no partner owns yet (loaded only while picking one).
"use client";

import { useQuery } from "@tanstack/react-query";
import { agencyPartnersApi } from "@/lib/api/agencyPartners";
import { agencyPartnerKeys, useAgencyPartnerScope } from "@/hooks/agency-partners/agencyPartnerKeys";

export function useAssignableVehicles(enabled: boolean) {
  const { scope, isAdmin } = useAgencyPartnerScope();
  const query = useQuery({
    queryKey: agencyPartnerKeys.assignable(scope),
    queryFn: agencyPartnersApi.assignableVehicles,
    enabled: enabled && isAdmin,
    staleTime: 0,
  });
  return { vehicles: query.data ?? [], loading: query.isPending, failed: query.isError };
}
