// src/hooks/useAgencyHealth.ts
import { useState, useEffect, useRef } from "react";
import { useLiveRefresh } from "@/hooks/useLiveRefresh";
import type { AgencyHealthData } from "@/lib/types";
import { tenantsApi } from "@/lib/api/tenants";

export function useAgencyHealth(tenantId: string | number) {
  const [data, setData] = useState<AgencyHealthData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [version, setVersion] = useState(0);
  const loadedFor = useRef<string | number | null>(null);
  // Live changes re-read quietly (bump `version`), keeping the numbers on screen.
  useLiveRefresh(() => setVersion((v) => v + 1), Boolean(tenantId), [
    "bookings",
    "vehicles",
    "invoices",
    "payments",
    "tenants",
  ]);

  useEffect(() => {
    let isMounted = true;
    // A re-read of the same agency is quiet; a different agency loads normally.
    const silent = loadedFor.current === tenantId;

    const fetchHealthData = async () => {
      try {
        if (!silent) {
          setIsLoading(true);
          setError(null);
        }

        // ✅ LIVE API CALL - Connects to GET /api/v1/tenants/{tenantId}/health
        const healthData = await tenantsApi.getHealthMetrics(tenantId);

        if (!isMounted) return;
        setData(healthData);
        loadedFor.current = tenantId;
      } catch (err: any) {
        if (!isMounted || silent) return;
        setError(err?.message || "Failed to load agency health data");
      } finally {
        if (isMounted && !silent) setIsLoading(false);
      }
    };

    fetchHealthData();

    return () => {
      isMounted = false;
    };
  }, [tenantId, version]);

  return { data, isLoading, error };
}
