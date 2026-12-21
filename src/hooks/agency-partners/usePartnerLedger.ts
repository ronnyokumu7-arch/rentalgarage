// src/hooks/agency-partners/usePartnerLedger.ts
// The partner's transactions, newest first, filtered on the server and loaded a page at a time.
"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { agencyPartnersApi, LEDGER_PAGE_SIZE } from "@/lib/api/agencyPartners";
import type { LedgerQuery } from "@/lib/agency-partners/types";
import { agencyPartnerKeys, useAgencyPartnerScope } from "@/hooks/agency-partners/agencyPartnerKeys";

export function usePartnerLedger(partnerId: number, query: LedgerQuery, enabled = true) {
  const { scope, isAdmin } = useAgencyPartnerScope();
  const result = useInfiniteQuery({
    queryKey: [...agencyPartnerKeys.ledger(scope, partnerId), query],
    queryFn: ({ pageParam }) => agencyPartnersApi.ledger(partnerId, query, pageParam),
    initialPageParam: undefined as number | undefined,
    getNextPageParam: (lastPage) =>
      lastPage.length === LEDGER_PAGE_SIZE ? lastPage[lastPage.length - 1].id : undefined,
    enabled: enabled && isAdmin && partnerId > 0,
  });
  return {
    entries: result.data?.pages.flat() ?? [],
    loading: result.isPending,
    failed: result.isError,
    retry: result.refetch,
    hasMore: result.hasNextPage,
    loadingMore: result.isFetchingNextPage,
    loadMore: result.fetchNextPage,
  };
}
