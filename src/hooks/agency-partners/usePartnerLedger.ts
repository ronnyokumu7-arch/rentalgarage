// src/hooks/agency-partners/usePartnerLedger.ts
// The partner's money history, newest first, loaded a page at a time.
"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { agencyPartnersApi, LEDGER_PAGE_SIZE } from "@/lib/api/agencyPartners";
import { agencyPartnerKeys, useAgencyPartnerScope } from "@/hooks/agency-partners/agencyPartnerKeys";

export function usePartnerLedger(partnerId: number) {
  const { scope, isAdmin } = useAgencyPartnerScope();
  const query = useInfiniteQuery({
    queryKey: agencyPartnerKeys.ledger(scope, partnerId),
    queryFn: ({ pageParam }) => agencyPartnersApi.ledger(partnerId, pageParam),
    initialPageParam: undefined as number | undefined,
    getNextPageParam: (lastPage) =>
      lastPage.length === LEDGER_PAGE_SIZE ? lastPage[lastPage.length - 1].id : undefined,
    enabled: isAdmin && partnerId > 0,
  });
  return {
    entries: query.data?.pages.flat() ?? [],
    loading: query.isPending,
    failed: query.isError,
    retry: query.refetch,
    hasMore: query.hasNextPage,
    loadingMore: query.isFetchingNextPage,
    loadMore: query.fetchNextPage,
  };
}
