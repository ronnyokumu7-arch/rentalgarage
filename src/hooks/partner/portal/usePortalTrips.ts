// src/hooks/partner/portal/usePortalTrips.ts
// The partner's trips, newest first, a page at a time.
"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { partnerPortalApi, PORTAL_TRIPS_PAGE } from "@/lib/api/partnerPortal";
import type { PortalTripQuery } from "@/lib/partner/types";
import { portalKeys, usePortalScope } from "./portalKeys";

export function usePortalTrips(query: PortalTripQuery) {
  const { scope, ready } = usePortalScope();
  const result = useInfiniteQuery({
    queryKey: portalKeys.trips(scope, query),
    queryFn: ({ pageParam }) => partnerPortalApi.trips(query, pageParam),
    initialPageParam: undefined as number | undefined,
    getNextPageParam: (last) => (last.length === PORTAL_TRIPS_PAGE ? last[last.length - 1].id : undefined),
    enabled: ready,
  });
  return {
    trips: result.data?.pages.flat() ?? [],
    loading: result.isPending,
    failed: result.isError,
    retry: result.refetch,
    hasMore: result.hasNextPage,
    loadingMore: result.isFetchingNextPage,
    loadMore: result.fetchNextPage,
  };
}
