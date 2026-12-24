// src/hooks/drivers/useDrivers.tsx
"use client";

import { APP_MESSAGES } from "@/lib/app-messages";
import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import toast from "@/lib/notifications";
import { buildCurrentOriginUrl } from "@/lib/public-links";
import { driversApi } from "@/lib/api/drivers";
import type { Driver, DriverCreate, DriverListItem, DriverUpdate } from "@/lib/types";
import { useLiveRefresh } from "@/hooks/useLiveRefresh";
import { useLoadOnChange } from "@/hooks/useLoadOnChange";
import { phoneMatches } from "@/lib/phone";
import { copyText } from "@/lib/utils/clipboard";
import { shownDriverStatus, type ShownDriverStatus } from "@/lib/drivers/shownStatus";
import { useAuth } from "@/context/auth-context";
import { useDashboardBookings } from "@/hooks/dashboard/dashboardQueries";
import { lateReturns } from "@/lib/attention/rules";

/** A status, or "overdue_trip": driving a booking that is past its return time. */
export type DriverFilter = ShownDriverStatus | "overdue_trip";

export function useDrivers() {
  const [loading, setLoading] = useState(false);
  const [drivers, setDrivers] = useState<DriverListItem[]>([]);
  const [search, setSearch] = useState("");
  // Filtered here, not by the server: the shown status (lib/drivers/shownStatus) turns an
  // Available driver with an expired licence into Inactive, and the toolbar counts
  // need every driver while one status is picked.
  const [statusFilter, setStatusFilter] = useState<DriverFilter | "">("");

  const [selectedDriver, setSelectedDriver] = useState<Driver | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  // ✅ FIX: Added 'silent' parameter. Background polls skip loading state and error toasts.
  // Typing fires a reload per keystroke; only the newest reply may land.
  const latestRequest = useRef(0);
  const fetchDrivers = useCallback(
    async (silent = false) => {
      const request = ++latestRequest.current;
      if (!silent) setLoading(true);
      try {
        const params: any = {
          page: 1,
          page_size: 200,
        };
        if (search) params.search = search;

        const data = await driversApi.list(params);
        if (request !== latestRequest.current) return;
        setDrivers(data);
      } catch (error: any) {
        console.error("Failed to load drivers:", error);
        // Only show error toasts on manual fetches, not silent background polls
        if (!silent && request === latestRequest.current) {
          toast.error(APP_MESSAGES.toastFailedToLoadDrivers);
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [search]
  );

  // Re-reads quietly when drivers change anywhere.
  useLiveRefresh(fetchDrivers, true, ["drivers"]);

  // First load shows loading; filter/search/tab changes reload quietly.
  useLoadOnChange(fetchDrivers);

  // ✅ Event listeners (SILENT) - Driver events from other tabs/modals
  useEffect(() => {
    const handleDriverEvent = () => fetchDrivers(true);
    window.addEventListener("driver:created", handleDriverEvent);
    window.addEventListener("driver:updated", handleDriverEvent);
    window.addEventListener("driver:archived", handleDriverEvent);
    window.addEventListener("driver:restored", handleDriverEvent);
    window.addEventListener("driver:verified", handleDriverEvent);

    return () => {
      window.removeEventListener("driver:created", handleDriverEvent);
      window.removeEventListener("driver:updated", handleDriverEvent);
      window.removeEventListener("driver:archived", handleDriverEvent);
      window.removeEventListener("driver:restored", handleDriverEvent);
      window.removeEventListener("driver:verified", handleDriverEvent);
    };
  }, [fetchDrivers]);

  // Drivers on a late trip: the Dashboard's late-return rule (shared, cached bookings query).
  const { user } = useAuth();
  const bookingsQuery = useDashboardBookings({ userId: user?.id, tenantId: user?.tenant_id ?? undefined });
  const overdueTripIds = useMemo(() => {
    const bookings = bookingsQuery.data ?? [];
    const late = new Set(lateReturns(bookings).map((b) => b.id));
    return new Set(bookings.filter((b) => late.has(b.id) && b.driver_id).map((b) => b.driver_id as number));
  }, [bookingsQuery.data]);

  // Filter locally (instant status switches and search feel)
  const filteredDrivers = useMemo(() => {
    const byStatus =
      statusFilter === "overdue_trip"
        ? drivers.filter((d) => overdueTripIds.has(d.id))
        : statusFilter
          ? drivers.filter((d) => shownDriverStatus(d) === statusFilter)
          : drivers;
    if (!search.trim()) return byStatus;
    const q = search.toLowerCase();
    return byStatus.filter(
      (d) =>
        d.full_name.toLowerCase().includes(q) ||
        phoneMatches(d.phone, q) ||
        d.id_number_masked?.toLowerCase().includes(q) ||
        d.dl_number_masked?.toLowerCase().includes(q)
    );
  }, [drivers, search, statusFilter, overdueTripIds]);

  // Fetch full detail
  const loadDriverDetail = async (id: number) => {
    setDetailLoading(true);
    try {
      const driver = await driversApi.get(id);
      setSelectedDriver(driver);
    } catch (error: any) {
      console.error("Failed to load driver:", error);
      toast.error(APP_MESSAGES.toastFailedToLoadDriverDetails);
    } finally {
      setDetailLoading(false);
    }
  };

  // CRUD operations
  const createDriver = async (payload: DriverCreate) => {
    try {
      await driversApi.create(payload);
      toast.success(APP_MESSAGES.toastDriverCreatedSuccessfully);

      window.dispatchEvent(new CustomEvent("driver:created"));

      // Manual action -> Loud refetch
      await fetchDrivers(true);
      return true;
    } catch (error: any) {
      toast.error(error.response?.data?.detail || APP_MESSAGES.toastFailedToCreateDriver);
      return false;
    }
  };

  const updateDriver = async (id: number, payload: DriverUpdate) => {
    try {
      await driversApi.update(id, payload);
      toast.success(APP_MESSAGES.toastDriverUpdatedSuccessfully);

      window.dispatchEvent(new CustomEvent("driver:updated", { detail: { driverId: id } }));

      // Manual action -> Loud refetch
      await fetchDrivers(true);
      setSelectedDriver(null);
      return true;
    } catch (error: any) {
      toast.error(error.response?.data?.detail || APP_MESSAGES.toastFailedToUpdateDriver);
      return false;
    }
  };

  const archiveDriver = async (id: number) => {
    try {
      await driversApi.archive(id);
      toast.success(APP_MESSAGES.toastDriverArchived);

      window.dispatchEvent(new CustomEvent("driver:archived", { detail: { driverId: id } }));

      // Manual action -> Loud refetch
      await fetchDrivers(true);
      setSelectedDriver(null);
      return true;
    } catch (error: any) {
      toast.error(error.response?.data?.detail || APP_MESSAGES.toastFailedToArchiveDriver);
      return false;
    }
  };

  const restoreDriver = async (id: number) => {
    try {
      await driversApi.restore(id);
      toast.success(APP_MESSAGES.toastDriverRestored);

      window.dispatchEvent(new CustomEvent("driver:restored", { detail: { driverId: id } }));

      // Manual action -> Loud refetch
      await fetchDrivers(true);
      return true;
    } catch (error: any) {
      toast.error(error.response?.data?.detail || APP_MESSAGES.toastFailedToRestoreDriver);
      return false;
    }
  };

  const startVerification = async (id: number) => {
    try {
      const res = await driversApi.startVerification(id);
      const verificationLink = buildCurrentOriginUrl(res.verification_link);
      toast.success(
        (t) => (
          <div className="flex flex-col gap-2">
            <span className="font-semibold text-sm">{APP_MESSAGES.toastDriverVerificationLinkGenerated}</span>
            <code className="text-2xs bg-black/5 dark:bg-white/10 p-1.5 rounded-ui break-all font-mono">
              {verificationLink}
            </code>
            <button
              onClick={() => {
                copyText(verificationLink);
                toast.dismiss(t.id);
                toast.success(APP_MESSAGES.linkCopied);
              }}
              className="text-xs font-bold text-[var(--color-primary)] hover:underline text-left w-fit"
            >
              {APP_MESSAGES.toastClickToCopyLink}
            </button>
          </div>
        ),
        { duration: 6000 }
      );
      return true;
    } catch (error: any) {
      toast.error(error.response?.data?.detail || APP_MESSAGES.toastFailedToStartVerification);
      return false;
    }
  };

  const reviewDriver = async (id: number, data: { decision: "approve" | "reject"; rejection_notes?: string }) => {
    try {
      await driversApi.reviewDriver(id, data);

      window.dispatchEvent(new CustomEvent("driver:verified", { detail: { driverId: id } }));

      // Manual action -> Loud refetch
      await fetchDrivers(true);

      return true;
    } catch (error: any) {
      toast.error(error.response?.data?.detail || APP_MESSAGES.toastFailedToReviewDriver);
      return false;
    }
  };

  const clearSelection = () => setSelectedDriver(null);

  return {
    loading,
    drivers: filteredDrivers,
    allDrivers: drivers,
    overdueTripCount: drivers.filter((d) => overdueTripIds.has(d.id)).length,
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    selectedDriver,
    detailLoading,
    loadDriverDetail,
    clearSelection,
    createDriver,
    updateDriver,
    archiveDriver,
    restoreDriver,
    startVerification,
    reviewDriver,
    refresh: () => fetchDrivers(false), // Manual refresh is loud
    refetch: () => fetchDrivers(true), // After an action: re-read quietly (no spinner, list and scroll stay).
    refetchSilent: () => fetchDrivers(true), // Silent refetch for internal use
  };
}
