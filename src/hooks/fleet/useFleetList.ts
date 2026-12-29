// src/hooks/fleet/useFleetList.ts
import { APP_MESSAGES } from "@/lib/app-messages";
import { confirmAction } from "@/lib/utils/confirmAction";
import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import toast from "@/lib/notifications";
import { getApiErrorMessage } from "@/lib/api-error";
import { vehiclesApi } from "@/lib/api/vehicles";
import type { Vehicle, VehicleStatus } from "@/lib/types";
import { useLiveRefresh } from "@/hooks/useLiveRefresh";
import { useRememberedList } from "@/hooks/useRememberedList";
import { recallPage } from "@/lib/page-memory";
import { insuranceAlerts, serviceDue } from "@/lib/attention/rules";

/** Statuses, plus the Dashboard's Needs Attention groups (lib/attention/rules). */
export type FleetFilter =
  | VehicleStatus
  | ""
  | "mileage_due"
  | "needs_attention"
  | "service_due"
  | "insurance_problem";

interface FleetListOptions {
  /**
   * Load and keep the fleet list (default true). A car's own page passes false:
   * it only borrows the actions, so it shouldn't download the whole fleet.
   */
  load?: boolean;
  /** What to re-read after an action. Default: the fleet list, quietly. */
  onChanged?: () => void | Promise<void>;
}

/**
 * The fleet list and its actions. Nothing here ever swaps the page for a
 * spinner after the first load: actions and live changes re-read quietly, so the
 * list, scroll, filters and open menus stay where they are.
 */
export function useFleetList({ load = true, onChanged }: FleetListOptions = {}) {
  // Remembered between visits: coming back shows the last list at once.
  const { items: vehicles, setItems: setVehicles, isRemembered } = useRememberedList<Vehicle>("fleet:all");
  const [loading, setLoading] = useState(() => load && recallPage("fleet:all") === undefined);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<FleetFilter>("");
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  const [garageVehicle, setGarageVehicle] = useState<Vehicle | null>(null);
  const [garageModalOpen, setGarageModalOpen] = useState(false);
  const [actionLoadingId, setActionLoadingId] = useState<number | null>(null);
  const [openDropdownId, setOpenDropdownId] = useState<number | null>(null);

  // ✅ FIX: Added 'silent' parameter. Background polls skip loading state and error toasts.
  const fetchVehicles = useCallback(async (silent = false) => {
    // Something already on screen (remembered) → refresh quietly.
    const loud = !silent && !isRemembered();
    if (loud) setLoading(true);
    try {
      const data = await vehiclesApi.list();
      setVehicles(data);
    } catch {
      // Only show error toasts on manual fetches, not silent background polls
      if (loud) {
        toast.error(APP_MESSAGES.toastFailedToLoadFleetData);
      }
    } finally {
      if (loud) setLoading(false);
    }
  }, [isRemembered, setVehicles]);

  // After an action: re-read quietly (never the loading screen).
  const onChangedRef = useRef(onChanged);
  onChangedRef.current = onChanged;
  const afterChange = useCallback(async () => {
    if (onChangedRef.current) await onChangedRef.current();
    else await fetchVehicles(true);
  }, [fetchVehicles]);

  // Re-reads quietly when cars change anywhere.
  useLiveRefresh(fetchVehicles, load, ["vehicles"]);

  // First load: the only time the loading screen shows.
  useEffect(() => {
    if (load) fetchVehicles(false);
  }, [fetchVehicles, load]);

  // ✅ Event listeners (SILENT) - vehicle events from other tabs/modals
  useEffect(() => {
    if (!load) return;
    const handleVehicleEvent = () => fetchVehicles(true);
    window.addEventListener("vehicle:created", handleVehicleEvent);
    window.addEventListener("vehicle:updated", handleVehicleEvent);

    return () => {
      window.removeEventListener("vehicle:created", handleVehicleEvent);
      window.removeEventListener("vehicle:updated", handleVehicleEvent);
    };
  }, [fetchVehicles, load]);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, statusFilter]);

  // Same rules as Needs Attention, so its "See all" lists exactly those cars.
  const serviceIds = useMemo(() => new Set(serviceDue(vehicles).map((v) => v.id)), [vehicles]);
  const insuranceIds = useMemo(() => new Set(insuranceAlerts(vehicles).map((v) => v.id)), [vehicles]);

  const filteredVehicles = useMemo(() => {
    const filtered = vehicles.filter((v) => {
      const searchLower = search.toLowerCase();
      const matchesSearch =
        v.make.toLowerCase().includes(searchLower) ||
        v.model.toLowerCase().includes(searchLower) ||
        v.plate_number.toLowerCase().includes(searchLower);

      let matchesStatus = true;
      if (statusFilter === "needs_attention") {
        matchesStatus = v.status === "pending_activation" || v.mileage_due === true;
      } else if (statusFilter === "service_due") {
        matchesStatus = serviceIds.has(v.id);
      } else if (statusFilter === "insurance_problem") {
        matchesStatus = insuranceIds.has(v.id);
      } else if (statusFilter === "mileage_due") {
        matchesStatus = v.mileage_due;
      } else if (statusFilter !== "") {
        matchesStatus = v.status === statusFilter;
      }

      return matchesSearch && matchesStatus;
    });

    return [...filtered].sort((a, b) => {
      const aRetired = a.status === "retired" ? 1 : 0;
      const bRetired = b.status === "retired" ? 1 : 0;
      return aRetired - bRetired;
    });
  }, [vehicles, search, statusFilter, serviceIds, insuranceIds]);

  const paginatedVehicles = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredVehicles.slice(start, start + pageSize);
  }, [filteredVehicles, currentPage, pageSize]);

  const totalPages = Math.max(1, Math.ceil(filteredVehicles.length / pageSize));

  const totalVehicles = vehicles.length;
  const availableVehicles = vehicles.filter((v) => v.status === "available").length;
  const rentedVehicles = vehicles.filter((v) => v.status === "rented").length;
  const mileageDueCount = vehicles.filter((v) => v.mileage_due).length;

  const handleStatusAction = async (id: number, action: string) => {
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
      await afterChange();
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
    if (!(await confirmAction("Are you sure you want to archive this vehicle?"))) return;
    setActionLoadingId(id);
    try {
      await vehiclesApi.archive(id);
      toast.success(APP_MESSAGES.vehicleArchived);
      await afterChange();
    } catch (error: unknown) {
      const err = error as { response?: { data?: { detail?: string } } };
      toast.error(err.response?.data?.detail || APP_MESSAGES.toastFailedToArchiveVehicle);
    } finally {
      setActionLoadingId(null);
      setOpenDropdownId(null);
    }
  };

  /**
   * Archive several cars (phone select mode): one question for all of them, one quiet
   * re-read, one summary. Returns false when the user says no, so the selection stays.
   */
  const handleArchiveMany = async (cars: Vehicle[]): Promise<boolean> => {
    if (cars.length === 0) return false;
    const n = cars.length;
    const question =
      n === 1
        ? `Archive ${cars[0].plate_number}? You can restore it later.`
        : `Archive these ${n} cars? You can restore them later.`;
    if (!(await confirmAction(question))) return false;

    const failed: string[] = [];
    for (const car of cars) {
      setActionLoadingId(car.id);
      try {
        await vehiclesApi.archive(car.id, { skipToast: true });
      } catch (error: unknown) {
        failed.push(`${car.plate_number}: ${getApiErrorMessage(error, "couldn't be archived")}`);
      }
    }
    setActionLoadingId(null);
    setOpenDropdownId(null);
    await afterChange();

    const done = n - failed.length;
    if (done > 0) toast.success(done === 1 ? "1 car archived." : `${done} cars archived.`);
    if (failed.length > 0) {
      toast.error(
        `${failed.length === 1 ? "1 car wasn't" : `${failed.length} cars weren't`} archived. ${failed.join(" · ")}`
      );
    }
    return true;
  };

  const handleRetire = async (id: number) => {
    if (!(await confirmAction("Are you sure you want to retire this vehicle? This is permanent."))) return;
    setActionLoadingId(id);
    try {
      await vehiclesApi.retire(id);
      toast.success(APP_MESSAGES.toastVehicleRetired);
      await afterChange();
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
      await afterChange();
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
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    serviceDueCount: serviceIds.size,
    insuranceProblemCount: insuranceIds.size,
    currentPage,
    setCurrentPage,
    pageSize,
    garageVehicle,
    setGarageVehicle,
    garageModalOpen,
    setGarageModalOpen,
    actionLoadingId,
    openDropdownId,
    setOpenDropdownId,
    handleStatusAction,
    handleArchive,
    handleArchiveMany,
    handleRetire,
    handleGarageSave,
    filteredVehicles,
    paginatedVehicles,
    totalPages,
    totalVehicles,
    availableVehicles,
    rentedVehicles,
    mileageDueCount,
    refetch: () => fetchVehicles(true), // After an action: re-read quietly (no spinner, list and scroll stay).
  };
}
