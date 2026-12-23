// src/hooks/partner/portal/usePortalTimeOff.ts
// The partner's time-off requests for one car: list, ask, cancel while pending.
"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "@/lib/notifications";
import { partnerPortalApi } from "@/lib/api/partnerPortal";
import type { TimeOffRequest } from "@/lib/partner/types";
import { portalKeys, usePortalScope } from "./portalKeys";

export function usePortalTimeOff(vehicleId: number) {
  const { scope, ready } = usePortalScope();
  const qc = useQueryClient();
  const key = portalKeys.timeOff(scope, vehicleId);

  const list = useQuery({
    queryKey: key,
    queryFn: () => partnerPortalApi.timeOff(vehicleId),
    enabled: ready && Number.isFinite(vehicleId),
  });

  const ask = useMutation({
    mutationFn: (data: Omit<TimeOffRequest, "vehicle_id">) =>
      partnerPortalApi.requestTimeOff({ ...data, vehicle_id: vehicleId }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: key });
      toast.success("Request sent. Your agency will answer soon.");
    },
  });

  const cancel = useMutation({
    mutationFn: (id: number) => partnerPortalApi.cancelTimeOff(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: key });
      toast.success("Request cancelled.");
    },
  });

  return {
    list,
    ask: ask.mutateAsync,
    asking: ask.isPending,
    cancel: (id: number) => cancel.mutate(id),
    cancelling: cancel.isPending ? (cancel.variables ?? null) : null,
  };
}
