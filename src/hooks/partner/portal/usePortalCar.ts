// src/hooks/partner/portal/usePortalCar.ts
"use client";

import { useQuery } from "@tanstack/react-query";
import { partnerPortalApi } from "@/lib/api/partnerPortal";
import { portalKeys, usePortalScope } from "./portalKeys";

export function usePortalCar(id: number) {
  const { scope, ready } = usePortalScope();
  return useQuery({
    queryKey: portalKeys.car(scope, id),
    queryFn: () => partnerPortalApi.car(id),
    enabled: ready && Number.isFinite(id) && id > 0,
    retry: false,
  });
}
