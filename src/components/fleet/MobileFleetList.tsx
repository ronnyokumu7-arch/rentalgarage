// src/components/fleet/MobileFleetList.tsx
"use client";

import type { FleetFilter } from "@/hooks/fleet/useFleetList";
import { useRouter } from "next/navigation";
import { useState, useRef, useEffect, useMemo, useCallback } from "react";
import { useTheme } from "next-themes";
import {
  Car,
  Archive,
  CircleNotch as Loader2,
  Wrench,
  Folder,
  FolderPlus,
  Speedometer,
  Funnel,
  CarProfile as CarFront,
} from "@phosphor-icons/react/ssr";
import { Plus, ShareNetwork } from "@phosphor-icons/react/ssr";
import { FloatingButton, FloatingDock } from "@/components/ui/FloatingDock";
import CollectionsModal from "@/components/fleet/CollectionsModal";
import FleetProfileSheet from "@/components/fleet/profile-sheet/FleetProfileSheet";
import ShareCatalogueSheet from "@/components/fleet/share/ShareCatalogueSheet";
import { hasFeature } from "@/lib/plans/features";
import type { SheetActionHandlers } from "@/components/fleet/profile-sheet/SheetActions";
import { useNewBookingChoices } from "@/components/bookings/NewBookingButton";
import MobilePageToolbar from "@/components/ui/MobilePageToolbar";
import FleetBanners from "@/components/fleet/mobile/FleetBanners";
import FleetSection from "@/components/fleet/mobile/FleetSection";
import type { FleetSectionData } from "@/components/fleet/mobile/types";
import { getCollections, type VehicleCollection } from "@/lib/collections";
import type { Vehicle } from "@/lib/types";

interface MobileFleetListProps {
  loading: boolean;
  search: string;
  setSearch: (v: string) => void;
  statusFilter: FleetFilter;
  setStatusFilter: (v: FleetFilter) => void;
  statusOptions: { label: string; value: string; count: number }[];
  activeTab: string;
  handleTabChange: (tab: string) => void;
  mobileTabs: { id: string; label: string; icon: React.ElementType }[];
  filteredVehicles: Vehicle[];
  setGarageVehicle: (v: Vehicle | null) => void;
  setGarageModalOpen: (open: boolean) => void;
  setEditVehicle: (v: Vehicle | null) => void;
  setIsEditModalOpen: (open: boolean) => void;
  handleStatusAction: (id: number, action: string) => void;
  handleArchive: (id: number) => void;
  /** Archive the selected cars with one question; false when the user says no. */
  handleArchiveMany: (cars: Vehicle[]) => Promise<boolean>;
  handleRetire: (id: number) => void;
  onAddVehicle: () => void;
}

export default function MobileFleetList({
  loading,
  search,
  setSearch,
  statusFilter,
  setStatusFilter,
  statusOptions,
  activeTab,
  handleTabChange,
  filteredVehicles,
  setGarageVehicle,
  setGarageModalOpen,
  setEditVehicle,
  setIsEditModalOpen,
  handleStatusAction,
  handleArchive,
  handleArchiveMany,
  handleRetire,
  onAddVehicle,
}: MobileFleetListProps) {
  const router = useRouter();
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isDark = mounted && (resolvedTheme === "dark" || resolvedTheme === "premium");

  // ─── Selection ────────────────────────────────────────────────────
  const [selected, setSelected] = useState<Vehicle[]>([]);
  const isSelecting = selected.length > 0;
  const selectedIds = useMemo(() => new Set(selected.map((v) => v.id)), [selected]);

  const [searchFocused, setSearchFocused] = useState(false);

  // ─── Collections ──────────────────────────────────────────────────
  const [collections, setCollections] = useState<VehicleCollection[]>([]);
  const [collapsedSections, setCollapsedSections] = useState<Record<string, boolean>>({});
  const [collectionsModalOpen, setCollectionsModalOpen] = useState(false);
  const [editingCollectionId, setEditingCollectionId] = useState<string | null>(null);
  const [collectionFilter, setCollectionFilter] = useState<string | null>(null);

  const loadCollections = useCallback(() => {
    setCollections(getCollections());
  }, []);

  useEffect(() => {
    loadCollections();
    const handler = () => loadCollections();
    window.addEventListener("rg.collections.changed", handler);
    return () => window.removeEventListener("rg.collections.changed", handler);
  }, [loadCollections]);

  const openCreateCollection = () => {
    setEditingCollectionId(null);
    setCollectionsModalOpen(true);
  };
  const openEditCollection = (id: string) => {
    setEditingCollectionId(id);
    setCollectionsModalOpen(true);
  };
  const toggleSection = (id: string) => setCollapsedSections((prev) => ({ ...prev, [id]: !prev[id] }));

  // ─── Long press ───────────────────────────────────────────────────
  const longPressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const longPressFired = useRef(false);
  const longPressStartPos = useRef<{ x: number; y: number } | null>(null);

  const sortedVehicles = useMemo(() => {
    return [...filteredVehicles].sort((a, b) => {
      const aKey = `${a.make} ${a.model}`.toLowerCase();
      const bKey = `${b.make} ${b.model}`.toLowerCase();
      return aKey.localeCompare(bKey);
    });
  }, [filteredVehicles]);

  const clearSelection = () => {
    setSelected([]);
    longPressFired.current = false;
  };

  const toggleSelection = (vehicle: Vehicle) => {
    setSelected((prev) => {
      const exists = prev.some((v) => v.id === vehicle.id);
      if (exists) return prev.filter((v) => v.id !== vehicle.id);
      return [...prev, vehicle];
    });
  };

  const handleTouchStart = (vehicle: Vehicle) => (e: React.TouchEvent) => {
    longPressFired.current = false;
    const touch = e.touches[0];
    if (!touch) return;
    longPressStartPos.current = { x: touch.clientX, y: touch.clientY };

    longPressTimer.current = setTimeout(() => {
      longPressFired.current = true;
      if (!isSelecting) setSelected([vehicle]);
      else toggleSelection(vehicle);
      if (typeof navigator !== "undefined" && "vibrate" in navigator) {
        navigator.vibrate(15);
      }
    }, 450);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!longPressTimer.current || !longPressStartPos.current) return;
    const touch = e.touches[0];
    if (!touch) return;
    const dx = Math.abs(touch.clientX - longPressStartPos.current.x);
    const dy = Math.abs(touch.clientY - longPressStartPos.current.y);
    if (dx > 8 || dy > 8) {
      if (longPressTimer.current) {
        clearTimeout(longPressTimer.current);
        longPressTimer.current = null;
      }
    }
  };

  const handleTouchEnd = () => {
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
  };

  useEffect(() => {
    if (!isSelecting) return;
    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (target.closest("[data-selection-zone]")) return;
      clearSelection();
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [isSelecting]);

  // ─── Batch actions ────────────────────────────────────────────────
  const handleBatchArchive = async () => {
    if (selected.length === 0) return;
    // One question for all of them; saying no keeps the selection.
    if (await handleArchiveMany(selected)) clearSelection();
  };

  const handleBatchMaintenance = () => {
    if (selected.length === 0) return;
    selected.forEach((v) => {
      if (v.status === "available") handleStatusAction(v.id, "maintenance");
    });
    clearSelection();
  };

  const handleBatchMileage = () => {
    if (selected.length === 0) return;
    setGarageVehicle(selected[0]);
    setGarageModalOpen(true);
    clearSelection();
  };

  const handleBatchAddToCollection = () => {
    if (selected.length === 0) return;
    setEditingCollectionId(null);
    setCollectionsModalOpen(true);
  };

  // ─── Car sheet ───────────────────────────────────────────────────
  // Tapping a car opens its profile sheet. The booking windows live here, not in
  // the sheet, so "Book this car" can close the sheet and still open with the car picked.
  const [sheetCar, setSheetCar] = useState<Vehicle | null>(null);
  const [sharingCatalogue, setSharingCatalogue] = useState(false);
  const [bookingCarId, setBookingCarId] = useState<number | null>(null);
  const booking = useNewBookingChoices(bookingCarId ? { vehicleId: bookingCarId } : undefined);
  const openSheet = (car: Vehicle) => {
    setBookingCarId(car.id);
    setSheetCar(car);
  };
  const closeSheet = () => setSheetCar(null);
  // Every action closes the sheet first, then does its job.
  const fromSheet = (run: (car: Vehicle) => void) => () => {
    const car = sheetCar;
    closeSheet();
    if (car) run(car);
  };
  const sheetHandlers: SheetActionHandlers = {
    bookingOptions: booking.options.map((o) => ({
      ...o,
      onSelect: () => {
        closeSheet();
        o.onSelect?.();
      },
    })),
    onViewTrip: (trip) => {
      closeSheet();
      router.push(`/dashboard/bookings/${trip.id}`);
    },
    onStatus: (action) => fromSheet((car) => handleStatusAction(car.id, action))(),
    onUpdateKm: fromSheet((car) => {
      setGarageVehicle(car);
      setGarageModalOpen(true);
    }),
    onEdit: fromSheet((car) => {
      setEditVehicle(car);
      setIsEditModalOpen(true);
    }),
    onProfile: (section) =>
      fromSheet((car) => router.push(`/dashboard/fleet/${car.id}${section ? `#${section}` : ""}`))(),
    onArchive: fromSheet((car) => handleArchive(car.id)),
    onRetire: fromSheet((car) => handleRetire(car.id)),
  };

  // ─── Derived data ────────────────────────────────────────────────
  const needsAttentionCount = statusOptions.find((o) => o.value === "needs_attention")?.count ?? 0;

  const baseVehicles = sortedVehicles;

  const groupedSections: FleetSectionData[] = useMemo(() => {
    if (collectionFilter) {
      const col = collections.find((c) => c.id === collectionFilter);
      if (!col) return [];
      return [
        {
          collection: col,
          vehicles: col.vehicleIds
            .map((id) => baseVehicles.find((v) => v.id === id))
            .filter((v): v is Vehicle => Boolean(v)),
        },
      ];
    }

    const sections = collections.map((c) => ({
      collection: c,
      vehicles: c.vehicleIds.map((id) => baseVehicles.find((v) => v.id === id)).filter((v): v is Vehicle => Boolean(v)),
    }));

    const groupedIds = new Set(collections.flatMap((c) => c.vehicleIds));
    const ungrouped = baseVehicles.filter((v) => !groupedIds.has(v.id));

    return [
      ...sections.filter((s) => s.vehicles.length > 0),
      ...(ungrouped.length > 0 ? [{ collection: null, vehicles: ungrouped }] : []),
    ];
  }, [collections, baseVehicles, collectionFilter]);

  const displayVehicles = baseVehicles;
  // Status filter: the everyday statuses, then the garage (pending activation and maintenance are left out of the list).
  const statusFilterOptions = [
    ...statusOptions.filter((opt) => opt.value !== "pending_activation" && opt.value !== "maintenance"),
    { label: "Garage", value: "maintenance" },
  ];

  // ─── Row handler factory ─────────────────────────────────────────
  const makeHandlers = (item: Vehicle) => ({
    onTouchStart: handleTouchStart(item),
    onTouchMove: handleTouchMove,
    onTouchEnd: handleTouchEnd,
    onClick: () => {
      if (longPressFired.current) {
        longPressFired.current = false;
        return;
      }
      if (isSelecting) {
        toggleSelection(item);
        return;
      }
      openSheet(item);
    },
    onMoreClick: (e: React.MouseEvent) => {
      e.stopPropagation();
      if (isSelecting) {
        toggleSelection(item);
        return;
      }
      openSheet(item);
    },
  });

  return (
    <div className="md:hidden animate-in fade-in animate-duration-300 relative">
      <MobilePageToolbar
        sticky
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search vehicle, plate, driver..."
        onSearchFocus={() => setSearchFocused(true)}
        onSearchBlur={() => setTimeout(() => setSearchFocused(false), 150)}
        filters={[
          {
            id: "fleet-collection",
            label: "Collection",
            options: collections.map((c) => ({ label: c.name, value: c.id })),
            value: collectionFilter,
            onChange: setCollectionFilter,
            icon: Folder,
            footerAction: { label: "New collection", icon: FolderPlus, onClick: openCreateCollection },
          },
          {
            id: "fleet-status",
            label: "Status",
            options: statusFilterOptions,
            value: statusFilter || null,
            onChange: (v) => setStatusFilter((v ?? "") as FleetFilter),
            icon: Funnel,
          },
        ]}
        selection={{
          count: selected.length,
          onClear: clearSelection,
          actions: [
            { label: "Add to collection", icon: FolderPlus, onClick: handleBatchAddToCollection, primary: true },
            { label: "Update mileage", icon: Speedometer, onClick: handleBatchMileage },
            { label: "Send to maintenance", icon: Wrench, onClick: handleBatchMaintenance },
            { label: "Archive", icon: Archive, onClick: () => void handleBatchArchive() },
          ],
        }}
      />

      <FleetBanners
        loading={loading}
        needsAttentionCount={needsAttentionCount}
        filteredVehicles={filteredVehicles}
        statusFilter={statusFilter}
        setStatusFilter={setStatusFilter}
        hidden={searchFocused || isSelecting}
      />

      {loading ? (
        <div className="p-12 text-center text-[var(--color-ink-muted)] flex items-center justify-center gap-2">
          <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" /> Loading vehicles...
        </div>
      ) : displayVehicles.length === 0 ? (
        <div className="p-12 text-center">
          <div className="w-16 h-16 rounded-ui bg-[var(--color-surface-hover)] border border-[var(--color-surface-border)] flex items-center justify-center mx-auto mb-4">
            <Car size={24} className="text-[var(--color-ink-subtle)]" aria-hidden="true" />
          </div>
          <h3 className="text-base font-bold text-[var(--color-ink)] mb-2">No vehicles found</h3>
          <p className="text-sm text-[var(--color-ink-muted)] mb-4">
            {search || statusFilter
              ? "Try adjusting your search query or filters."
              : "Add your first vehicle to get started."}
          </p>
        </div>
      ) : (
        <div className="pb-4">
          <div className="bg-[var(--color-surface)] rounded-ui overflow-hidden">
            {groupedSections.map((section, sIdx) => {
              const isUngrouped = section.collection === null;
              const sectionId = isUngrouped ? "__ungrouped__" : section.collection!.id;
              const isCollapsed = !isUngrouped && collapsedSections[sectionId];

              return (
                <FleetSection
                  key={sectionId}
                  section={section}
                  isCollapsed={isCollapsed}
                  onToggleCollapse={() => toggleSection(sectionId)}
                  onEditCollection={isUngrouped ? undefined : () => openEditCollection(section.collection!.id)}
                  isMounted={mounted}
                  isDark={isDark}
                  isSelecting={isSelecting}
                  selectedIds={selectedIds}
                  makeHandlers={makeHandlers}
                  isFirst={sIdx === 0}
                />
              );
            })}
          </div>
        </div>
      )}

      <FleetProfileSheet vehicle={sheetCar} onClose={closeSheet} handlers={sheetHandlers} />
      {booking.modals}

      {/* FAB stack */}
      {!isSelecting && !searchFocused && (
        <FloatingDock hiddenFrom="lg">
          {activeTab !== "fleet" && (
            <FloatingButton
              variant="secondary"
              icon={CarFront}
              label="Back to Vehicles"
              onClick={() => handleTabChange("fleet")}
            />
          )}
          {activeTab === "fleet" && hasFeature("car_catalogue") && (
            <FloatingButton
              variant="secondary"
              icon={ShareNetwork}
              label="Share catalogue"
              onClick={() => setSharingCatalogue(true)}
            />
          )}
          <FloatingButton icon={Plus} label="Add Vehicle" onClick={onAddVehicle} />
        </FloatingDock>
      )}
      <ShareCatalogueSheet open={sharingCatalogue} onClose={() => setSharingCatalogue(false)} />

      {/* Collections modal */}
      <CollectionsModal
        open={collectionsModalOpen}
        onClose={() => {
          setCollectionsModalOpen(false);
          setEditingCollectionId(null);
        }}
        vehicles={sortedVehicles}
        initialVehicleIds={selected.map((v) => v.id)}
        editingCollectionId={editingCollectionId}
      />
    </div>
  );
}
