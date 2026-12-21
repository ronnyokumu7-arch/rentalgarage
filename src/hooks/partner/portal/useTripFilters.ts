// src/hooks/partner/portal/useTripFilters.ts
// Trip list filters. The car comes from the address (?car=12), so a car card can link straight to its trips.
"use client";

import { useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { PortalTripQuery, PortalTripStatus } from "@/lib/partner/types";

export type TripTab = "all" | PortalTripStatus;

export function useTripFilters() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [tab, setTab] = useState<TripTab>("all");

  const raw = Number(params.get("car"));
  const vehicleId = Number.isInteger(raw) && raw > 0 ? raw : null;

  const setVehicleId = (id: number | null) => {
    router.replace(id ? `${pathname}?car=${id}` : pathname, { scroll: false });
  };

  const query = useMemo<PortalTripQuery>(
    () => ({ ...(tab !== "all" ? { status: tab } : {}), ...(vehicleId ? { vehicle_id: vehicleId } : {}) }),
    [tab, vehicleId],
  );

  return { tab, setTab, vehicleId, setVehicleId, query, narrowed: tab !== "all" || vehicleId !== null };
}
