// src/hooks/vehicle-profile/useVehicleOwner.ts
// The partner who owns this car. Agency admins only (staff can't see partner money).
"use client";

import { useEffect, useState } from "react";
import { vehicleProfileApi, type VehicleOwner } from "@/lib/api/vehicleProfile";

export function useVehicleOwner(vehicleId: number, allowed: boolean) {
  const [owner, setOwner] = useState<VehicleOwner | null>(null);

  useEffect(() => {
    if (!allowed) return;
    let live = true;
    vehicleProfileApi
      .owner(vehicleId)
      .then((o) => live && setOwner(o))
      .catch(() => live && setOwner(null));
    return () => {
      live = false;
    };
  }, [vehicleId, allowed]);

  return owner;
}
