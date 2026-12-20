// src/hooks/agency-partners/useAgencyPartners.ts
// The agency's partners, for the list page.
"use client";

import { useQuery } from "@tanstack/react-query";
import { agencyPartnersApi } from "@/lib/api/agencyPartners";
import { agencyPartnerKeys, useAgencyPartnerScope } from "@/hooks/agency-partners/agencyPartnerKeys";

export function useAgencyPartners() {
  const { scope, isAdmin, ready } = useAgencyPartnerScope();
  const query = useQuery({
    queryKey: agencyPartnerKeys.list(scope),
    queryFn: agencyPartnersApi.list,
    enabled: isAdmin,
  });
  return {
    partners: query.data ?? [],
    loading: !ready || (isAdmin && query.isPending),
    failed: query.isError,
    retry: query.refetch,
    isAdmin,
    ready,
  };
}
