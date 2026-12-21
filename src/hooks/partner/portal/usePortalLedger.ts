// src/hooks/partner/portal/usePortalLedger.ts
// The partner's transactions, filtered on the server, a page at a time.
"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { partnerPortalApi, PORTAL_LEDGER_PAGE } from "@/lib/api/partnerPortal";
import type { LedgerQuery } from "@/lib/agency-partners/types";
import { portalKeys, usePortalScope } from "./portalKeys";

export function usePortalLedger(query: LedgerQuery, enabled = true) {
  const { scope, ready } = usePortalScope();
  const result = useInfiniteQuery({
    queryKey: portalKeys.ledger(scope, query),
    queryFn: ({ pageParam }) => partnerPortalApi.ledger(query, pageParam),
    initialPageParam: undefined as number | undefined,
    getNextPageParam: (last) => (last.length === PORTAL_LEDGER_PAGE ? last[last.length - 1].id : undefined),
    enabled: enabled && ready,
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
