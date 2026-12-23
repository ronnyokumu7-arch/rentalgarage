// src/hooks/driver-profile/useDriverProfile.ts
// One driver and their trips, for the agency's driver page.
"use client";

import { useCallback, useEffect, useState } from "react";
import { driverProfileApi, type DriverTrip } from "@/lib/api/driverProfile";
import type { Driver } from "@/lib/types";
import { useLiveRefresh } from "@/hooks/useLiveRefresh";

export function useDriverProfile(driverId: number) {
  const [driver, setDriver] = useState<Driver | null>(null);
  const [trips, setTrips] = useState<DriverTrip[] | null>(null);
  const [missing, setMissing] = useState(false);

  // `silent` re-reads (live changes) keep what is shown if they fail. Edit
  // windows copy the values when opened, so a re-read never changes typing.
  const reload = useCallback(
    (silent = false) => {
      driverProfileApi
        .driver(driverId)
        .then((d) => {
          setDriver(d);
          setMissing(false);
        })
        .catch(() => {
          if (!silent) setMissing(true);
        });
      driverProfileApi
        .trips(driverId)
        .then(setTrips)
        .catch(() => {
          if (!silent) setTrips([]);
        });
    },
    [driverId]
  );

  useEffect(() => {
    reload();
  }, [reload]);

  useLiveRefresh(reload, true, ["drivers", "bookings"]);

  return { driver, setDriver, trips, missing, reload: () => reload(true) };
}
