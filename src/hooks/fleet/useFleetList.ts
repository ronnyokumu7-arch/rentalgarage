// src/hooks/fleet/useFleetList.ts
import { APP_MESSAGES } from "@/lib/app-messages";
import { confirmAction } from "@/lib/utils/confirmAction";
import { useState, useEffect, useMemo, useCallback } from "react";
import toast from "@/lib/notifications";
import { vehiclesApi } from "@/lib/api/vehicles";
import type { Vehicle, VehicleStatus } from "@/lib/types";
import { useLiveRefresh } from "@/hooks/useLiveRefresh";

/**
 * ✅ Extend the filter type to include the pseudo-statuses `mileage_due` and `needs_attention`.
 * Backend never sends these — they are client-side derived filters for
 * "vehicles that need a mileage log after a trip ended" and "vehicles needing immediate action".
 */
export type FleetFilter = VehicleStatus | "" | "mileage_due" | "needs_attention";

export function useFleetList() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<FleetFilter>("");
  const [currentPage, setCurrentPage] = useState(1);
  // ✅ MODEL A: Desktop gets 10 rows. Mobile will consume the un-sliced filteredVehicles.
  const pageSize = 10;

  const [garageVehicle, setGarageVehicle] = useState<Vehicle | null>(null);
  const [garageModalOpen, setGarageModalOpen] = useState(false);
  const [actionLoadingId, setActionLoadingId] = useState<number | null>(null);
  const [openDropdownId, setOpenDropdownId] = useState<number | null>(null);

  const [pricingVehicle, setPricingVehicle] = useState<Vehicle | null>(null);
  const [isPricingModalOpen, setIsPricingModalOpen] = useState(false);

  const fetchVehicles = useCallback(async () => {
    setLoading(true);
    try {
      const data = await vehiclesApi.list();
      setVehicles(data);
    } catch {
      toast.error(APP_MESSAGES.toastFailedToLoadFleetData);
    } finally {
      setLoading(false);
    }
  }, []);

  useLiveRefresh(fetchVehicles);

  useEffect(() => {
    fetchVehicles();
  }, [fetchVehicles]);

  useEffect(() => {
    const handleVehicleEvent = () => fetchVehicles();
    window.addEventListener("vehicle:created", handleVehicleEvent);
    window.addEventListener("vehicle:updated", handleVehicleEvent);

    return () => {
      window.removeEventListener("vehicle:created", handleVehicleEvent);
      window.removeEventListener("vehicle:updated", handleVehicleEvent);
    };
  }, [fetchVehicles]);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, statusFilter]);

  // ✅ SINGLE SOURCE OF TRUTH: all filtering (search + status + mileage_due + needs_attention) happens once,
  // then a stable sort pushes retired vehicles to the bottom.
  const filteredVehicles = useMemo(() => {
    const filtered = vehicles.filter((v) => {
      const searchLower = search.toLowerCase();
      const matchesSearch =
        v.make.toLowerCase().includes(searchLower) ||
        v.model.toLowerCase().includes(searchLower) ||
        v.plate_number.toLowerCase().includes(searchLower);

      let matchesStatus = true;
      if (statusFilter === "needs_attention") {
        // ✅ Consolidated filter: Pending Activation OR Mileage Due
        matchesStatus = v.status === "pending_activation" || v.mileage_due === true;
      } else if (statusFilter === "mileage_due") {
        matchesStatus = v.mileage_due;
      } else if (statusFilter !== "") {
        matchesStatus = v.status === statusFilter;
      }

      return matchesSearch && matchesStatus;
    });

    // ✅ Retired vehicles always sort to the bottom; otherwise keep original order.
    return [...filtered].sort((a, b) => {
      const aRetired = a.status === "retired" ? 1 : 0;
      const bRetired = b.status === "retired" ? 1 : 0;
      return aRetired - bRetired;
    });
  }, [vehicles, search, statusFilter]);

  // ✅ Desktop slicing (mobile ignores this and uses filteredVehicles directly).
  const paginatedVehicles = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredVehicles.slice(start, start + pageSize);
  }, [filteredVehicles, currentPage, pageSize]);

  // ✅ Guard against 0/0 on empty results.
  const totalPages = Math.max(1, Math.ceil(filteredVehicles.length / pageSize));

  const totalVehicles = vehicles.length;
  const availableVehicles = vehicles.filter((v) => v.status === "available").length;
  const rentedVehicles = vehicles.filter((v) => v.status === "rented").length;
  const mileageDueCount = vehicles.filter((v) => v.mileage_due).length;

  const handleStatusAction = async (id: number, action: string) => {
    const vehicle = filteredVehicles.find((v) => v.id === id);
    if (action === "activate" && vehicle?.owner_id) {
      setPricingVehicle(vehicle);
      setIsPricingModalOpen(true);
      return;
    }

    setActionLoadingId(id);
    try {
      if (action === "activate") {
        await vehiclesApi.activate(id);
        toast.success(APP_MESSAGES.toastVehicleActivatedSuccessfully);
      } else if (action === "maintenance") {
        await vehiclesApi.sendToMaintenance(id);
        toast.success(APP_MESSAGES.vehicleSentToMaintenance);
      } else if (action === "reactivate") {
        await vehiclesApi.reactivate(id);
        toast.success(APP_MESSAGES.toastVehicleReactivatedSuccessfully);
      } else if (action === "restore") {
        await vehiclesApi.restore(id);
        toast.success(APP_MESSAGES.vehicleRestored);
      } else if (action === "retire") {
        await vehiclesApi.retire(id);
        toast.success(APP_MESSAGES.toastVehicleRetiredSuccessfully);
      } else {
        console.warn(`Unhandled fleet action: ${action}`);
        toast.error(APP_MESSAGES.toastActionNotSupported);
        return;
      }
      await fetchVehicles();
    } catch (error: unknown) {
      const err = error as { response?: { data?: { detail?: string } } };
      const errorMsg = err.response?.data?.detail || "Failed to update vehicle";
      toast.error(errorMsg);
    } finally {
      setActionLoadingId(null);
      setOpenDropdownId(null);
    }
  };

  const handleArchive = async (id: number) => {
    if (!confirmAction("Are you sure you want to archive this vehicle?")) return;
    setActionLoadingId(id);
    try {
      await vehiclesApi.archive(id);
      toast.success(APP_MESSAGES.vehicleArchived);
      await fetchVehicles();
    } catch (error: unknown) {
      const err = error as { response?: { data?: { detail?: string } } };
      toast.error(err.response?.data?.detail || APP_MESSAGES.toastFailedToArchiveVehicle);
    } finally {
      setActionLoadingId(null);
      setOpenDropdownId(null);
    }
  };

  const handleRetire = async (id: number) => {
    if (!confirmAction("Are you sure you want to retire this vehicle? This is permanent.")) return;
    setActionLoadingId(id);
    try {
      await vehiclesApi.retire(id);
      toast.success(APP_MESSAGES.toastVehicleRetired);
      await fetchVehicles();
    } catch (error: unknown) {
      const err = error as { response?: { data?: { detail?: string } } };
      toast.error(err.response?.data?.detail || APP_MESSAGES.toastFailedToRetireVehicle);
    } finally {
      setActionLoadingId(null);
      setOpenDropdownId(null);
    }
  };

  const handleGarageSave = async (payload: { current_mileage: number; next_service_km?: number | null }) => {
    if (!garageVehicle) return;
    setActionLoadingId(garageVehicle.id);
    try {
      if (garageVehicle.mileage_due) {
        await vehiclesApi.updateMileage(garageVehicle.id, payload);
        toast.success(APP_MESSAGES.mileageUpdatedAvailable);
      } else {
        await vehiclesApi.update(garageVehicle.id, payload);
        toast.success(APP_MESSAGES.vehicleMileageUpdated);
      }
      setGarageModalOpen(false);
      setGarageVehicle(null);
      await fetchVehicles();
    } catch (error: unknown) {
      const err = error as { response?: { data?: { detail?: string; message?: string } } };
      toast.error(err.response?.data?.message || err.response?.data?.detail || APP_MESSAGES.toastFailedToUpdateMileage);
      throw error;
    } finally {
      setActionLoadingId(null);
    }
  };

  return {
	vehicles,
    loading,
    search, setSearch,
    statusFilter, setStatusFilter,
    currentPage, setCurrentPage,
    pageSize,
    garageVehicle, setGarageVehicle,
    garageModalOpen, setGarageModalOpen,
    actionLoadingId,
    openDropdownId, setOpenDropdownId,
    handleStatusAction,
    handleArchive,
    handleRetire,
    handleGarageSave,
    filteredVehicles,    // ✅ full filtered list → mobile + dropdown counts
    paginatedVehicles,   // ✅ sliced to 10 → desktop table
    totalPages,
    totalVehicles,
    availableVehicles,
    rentedVehicles,
    mileageDueCount,
    refetch: fetchVehicles,
    pricingVehicle,
    setPricingVehicle,
    isPricingModalOpen,
    setIsPricingModalOpen,
  };
}
