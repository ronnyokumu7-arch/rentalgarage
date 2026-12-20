// src/hooks/agency-partners/useAgencyPartner.ts
// One partner: profile, agreement, cars and this cycle's statement.
"use client";

import { useQuery } from "@tanstack/react-query";
import { AxiosError } from "axios";
import { agencyPartnersApi } from "@/lib/api/agencyPartners";
import { agencyPartnerKeys, useAgencyPartnerScope } from "@/hooks/agency-partners/agencyPartnerKeys";

export function useAgencyPartner(partnerId: number) {
  const { scope, isAdmin, ready } = useAgencyPartnerScope();
  const valid = Number.isInteger(partnerId) && partnerId > 0;
  const query = useQuery({
    queryKey: agencyPartnerKeys.detail(scope, partnerId),
    queryFn: () => agencyPartnersApi.get(partnerId),
    enabled: isAdmin && valid,
  });
  const notFound =
    !valid || (query.error instanceof AxiosError && query.error.response?.status === 404);
  return {
    detail: query.data ?? null,
    loading: !ready || (isAdmin && valid && query.isPending),
    notFound,
    failed: query.isError && !notFound,
    retry: query.refetch,
    isAdmin,
    ready,
  };
}
