// src/hooks/auth/useRememberedDevices.ts
// Loads a list of remembered devices and removes them. `userId` = a team
// member's devices (admin view); omitted = your own.
"use client";

import { useCallback, useEffect, useState } from "react";
import { devicesApi } from "@/lib/api/devices";
import type { RememberedDevice } from "@/lib/types";

export function useRememberedDevices(userId?: number) {
  const [devices, setDevices] = useState<RememberedDevice[]>([]);
  const [loading, setLoading] = useState(true);
  const [unavailable, setUnavailable] = useState(false);
  const [removingId, setRemovingId] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setDevices(userId ? await devicesApi.forMember(userId) : await devicesApi.mine());
      setUnavailable(false);
    } catch {
      // e.g. an admin looking at the owner's devices, which only the owner manages
      setUnavailable(true);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    void load();
  }, [load]);

  const remove = async (deviceId: number) => {
    setRemovingId(deviceId);
    try {
      if (userId) await devicesApi.forgetForMember(userId, deviceId);
      else await devicesApi.forget(deviceId);
      setDevices((list) => list.filter((d) => d.id !== deviceId));
    } catch {
      await load();
    } finally {
      setRemovingId(null);
    }
  };

  return { devices, loading, unavailable, removingId, remove, reload: load };
}
