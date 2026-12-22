// src/hooks/auth/useRememberedDevices.ts
// Loads a list of remembered devices and removes them, from any source
// (your own agency devices, a team member's, or a partner's own).
"use client";

import { useCallback, useEffect, useState } from "react";
import type { RememberedDevice } from "@/lib/types";

export interface DeviceSource {
  list: () => Promise<RememberedDevice[]>;
  forget: (deviceId: number) => Promise<unknown>;
}

/** `source` must be stable (a module constant or memoised). */
export function useRememberedDevices(source: DeviceSource) {
  const [devices, setDevices] = useState<RememberedDevice[]>([]);
  const [loading, setLoading] = useState(true);
  const [unavailable, setUnavailable] = useState(false);
  const [removingId, setRemovingId] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setDevices(await source.list());
      setUnavailable(false);
    } catch {
      // e.g. an admin looking at the owner's devices, which only the owner manages
      setUnavailable(true);
    } finally {
      setLoading(false);
    }
  }, [source]);

  useEffect(() => {
    void load();
  }, [load]);

  const remove = async (deviceId: number) => {
    setRemovingId(deviceId);
    try {
      await source.forget(deviceId);
      setDevices((list) => list.filter((d) => d.id !== deviceId));
    } catch {
      await load();
    } finally {
      setRemovingId(null);
    }
  };

  return { devices, loading, unavailable, removingId, remove, reload: load };
}
