// src/hooks/client-portal/useOwnTrips.ts
// The signed-in client's own bookings, for their profile page.
"use client";

import { useEffect, useState } from "react";
import { clientsApi, type PortalBooking } from "@/lib/api/clients";
import { useLiveRefresh } from "@/hooks/useLiveRefresh";

export function useOwnTrips() {
  const [bookings, setBookings] = useState<PortalBooking[] | null>(null);
  const [failed, setFailed] = useState(false);

  const [version, setVersion] = useState(0);
  // New or changed bookings appear quietly; a failed re-read keeps the list.
  useLiveRefresh(() => setVersion((v) => v + 1), true, ["bookings"]);

  useEffect(() => {
    let live = true;
    const silent = version > 0;
    clientsApi
      .getMyBookings({ page: 1, page_size: 100 })
      .then((items) => live && setBookings(items))
      .catch(() => {
        if (!live || silent) return;
        setBookings([]);
        setFailed(true);
      });
    return () => {
      live = false;
    };
  }, [version]);

  return { bookings, failed };
}
