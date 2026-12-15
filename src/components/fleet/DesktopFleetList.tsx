// src/components/fleet/DesktopFleetList.tsx
"use client";

import { useRouter } from "next/navigation";
import { useMemo } from "react";
import {
  Car, Archive, Shield,
  Funnel as Filter, Prohibit as Ban, Wrench, CarProfile as CarFront,
  Money as Banknote,
} from "@phosphor-icons/react/ssr";
import DataTable, { RowAction, ColumnMeta } from "@/components/ui/DataTable";
import ListToolbar, { ToolbarMetric } from "@/components/ui/ListToolbar";
import VehicleStatusPill from "@/components/fleet/VehicleStatusPill";
import type { Vehicle, VehicleStatus, Booking } from "@/lib/types";

/* ──────────────────────────────────────────────────────────────────────
   Static config
────────────────────────────────────────────────────────────────────── */

const FLEET_FILTER_OPTIONS: { value: VehicleStatus | ""; label: string }[] = [
  { value: "", label: "All Statuses" },
  { value: "pending_activation", label: "Pending Activation" },
  { value: "available", label: "Available" },
  { value: "rented", label: "Rented" },
  { value: "maintenance", label: "Maintenance" },
  { value: "retired", label: "Retired" },
];

const formatPlate = (plate: string) => plate.replace(/([A-Za-z])(\d)/, "$1 $2").toUpperCase();

/* ──────────────────────────────────────────────────────────────────────
   Props
────────────────────────────────────────────────────────────────────── */

interface DesktopFleetListProps {
  loading: boolean;
  search: string;
  setSearch: (v: string) => void;
  statusFilter: VehicleStatus | "" | "mileage_due" | "needs_attention";
  setStatusFilter: (v: VehicleStatus | "" | "mileage_due" | "needs_attention") => void;
  currentPage: number;
  setCurrentPage: (p: number) => void;
  pageSize: number;
  totalPages: number;
  filteredVehicles: Vehicle[];
  paginatedVehicles: Vehicle[];
  totalVehicles: number;
  availableVehicles: number;
  rentedVehicles: number;
  mileageDueCount: number;
  activeRentals: Record<number, Booking>;
  setGarageVehicle: (v: Vehicle | null) => void;
  setGarageModalOpen: (open: boolean) => void;
  setPricingVehicle: (v: Vehicle | null) => void;
  setIsPricingModalOpen: (open: boolean) => void;
  handleStatusAction: (id: number, action: string) => void;
  handleArchive: (id: number) => void;
  handleRetire: (id: number) => void;
  onAddVehicle: () => void;
}

export default function DesktopFleetList({
  loading,
  search,
  setSearch,
  statusFilter,
  setStatusFilter,
  currentPage,
  setCurrentPage,
  pageSize,
  totalPages,
  filteredVehicles,
  paginatedVehicles,
  totalVehicles: _totalVehicles,
  availableVehicles,
  rentedVehicles,
  mileageDueCount = 0,
  setGarageVehicle,
  setGarageModalOpen,
  setPricingVehicle,
  setIsPricingModalOpen,
  handleStatusAction,
  handleArchive,
  handleRetire,
  onAddVehicle,
}: DesktopFleetListProps) {
  const router = useRouter();

  const garageVehiclesCount = useMemo(
    () => filteredVehicles.filter((v) => v.mileage_due || v.status === "maintenance").length,
    [filteredVehicles]
  );

  // ✅ Metrics for the shared ListToolbar
  const metrics: ToolbarMetric[] = [
    { label: "Available", value: availableVehicles, className: "text-blue-500" },
    { label: "Rented", value: rentedVehicles, className: "text-emerald-500" },
    { label: "Garage", value: garageVehiclesCount, className: "text-amber-500" },
    ...(mileageDueCount > 0 ? [{ label: "Update Mileage", value: mileageDueCount, className: "text-orange-500" }] : []),
  ];

  // ✅ Filter options for the shared ListToolbar
  const filterOptions = FLEET_FILTER_OPTIONS.filter((opt) => opt.value !== "").map((opt) => ({
    ...opt,
    count: filteredVehicles.filter((vehicle) => vehicle.status === opt.value).length,
  }));

  const getVehicleActions = (vehicle: Vehicle): RowAction<Vehicle>[] => {
    const actions: RowAction<Vehicle>[] = [
      {
        label: "Vehicle Profile",
        icon: Car,
        onClick: () => router.push(`/dashboard/fleet/${vehicle.id}`),
      },
    ];

    if (vehicle.is_archived) {
      actions.push({
        label: "Restore Vehicle",
        icon: Archive,
        variant: "primary",
        onClick: () => handleStatusAction(vehicle.id, "restore"),
      });
    } else {
      if (vehicle.status === "pending_activation") {
        const isInvestorAsset = !!vehicle.owner_id;
        actions.push({
          label: isInvestorAsset ? "Review & Set Pricing" : "Activate Vehicle",
          icon: Shield,
          variant: "primary",
          onClick: () => handleStatusAction(vehicle.id, "activate"),
        });
      } else if (vehicle.owner_id) {
        actions.push({
          label: "Edit Lease Agreement",
          icon: Banknote,
          variant: "default",
          onClick: () => {
            setPricingVehicle(vehicle);
            setIsPricingModalOpen(true);
          },
        });
      }

      if (vehicle.mileage_due || vehicle.status === "maintenance") {
        actions.push({
          label: "Update Mileage",
          icon: Wrench,
          variant: "default",
          onClick: () => {
            setGarageVehicle(vehicle);
            setGarageModalOpen(true);
          },
        });
      }

      if (vehicle.status === "maintenance") {
        actions.push({
          label: "Reactivate Vehicle",
          icon: Shield,
          variant: "primary",
          onClick: () => handleStatusAction(vehicle.id, "reactivate"),
        });
      }

      if (vehicle.status === "available") {
        actions.push({
          label: "Send to Maintenance",
          icon: Shield,
          variant: "default",
          onClick: () => handleStatusAction(vehicle.id, "maintenance"),
        });
      }

      actions.push(
        {
          label: "Quick Garage",
          icon: Wrench,
          variant: "default",
          separator: true,
          onClick: () => {
            setGarageVehicle(vehicle);
            setGarageModalOpen(true);
          },
        },
        {
          label: "Archive",
          icon: Archive,
          variant: "default",
          onClick: () => handleArchive(vehicle.id),
        },
        {
          label: "Retire",
          icon: Ban,
          variant: "danger",
          onClick: () => handleRetire(vehicle.id),
        }
      );
    }

    return actions;
  };

  return (
    <div className="hidden md:block bg-[var(--color-surface)] rounded-2xl border border-[var(--color-surface-border)] shadow-[var(--shadow-card)] overflow-hidden animate-in fade-in duration-300">

      {/* ✅ Shared ListToolbar replaces the inline toolbar */}
      <ListToolbar
        metrics={metrics}
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search make, model, plate..."
        filterId="fleet-status"
        filterLabel="Status"
        filterValue={statusFilter || null}
        onFilterChange={(value) => setStatusFilter((value || "") as VehicleStatus | "" | "mileage_due" | "needs_attention")}
        filterOptions={filterOptions}
        filterIcon={Filter}
        action={
          <button
            onClick={onAddVehicle}
            className="h-10 px-4 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-all shadow-sm flex-shrink-0"
          >
            <CarFront size={14} weight="bold" aria-hidden="true" />
            Add Vehicle
          </button>
        }
      />

      {filteredVehicles.length === 0 ? (
        <div className="p-12 text-center">
          <div className="w-16 h-16 rounded-2xl bg-[var(--color-surface-hover)] border border-[var(--color-surface-border)] flex items-center justify-center mx-auto mb-4">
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
        <DataTable
          data={paginatedVehicles}
          columns={[
            {
              header: "Vehicle",
              accessorKey: "make",
              // ✅ Primary column — takes the remaining space (Vercel-style flex column)
              meta: { flex: true, minWidth: 260 } as ColumnMeta,
              cell: ({ row }) => {
                const v = row.original;
                const isInvestor = !!v.owner_id;
                return (
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                        isInvestor
                          ? "bg-purple-500/10 border border-purple-500/20 text-purple-600 dark:text-purple-400"
                          : "bg-[var(--color-surface-hover)] border border-[var(--color-surface-border)] text-[var(--color-ink-subtle)]"
                      }`}
                      title={isInvestor ? "Investor Owned Vehicle" : undefined}
                    >
                      <Car size={16} aria-hidden="true" />
                    </div>
                    <div className="min-w-0 flex flex-col">
                      {/* Inline link kept — a name click still navigates without opening the menu */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          router.push(`/dashboard/fleet/${v.id}`);
                        }}
                        className="text-sm font-semibold text-[var(--color-ink)] truncate hover:text-[var(--color-primary)] transition-colors text-left"
                      >
                        {v.make} {v.model}
                      </button>
                      <p className="text-xs text-[var(--color-ink-muted)] font-mono truncate">YOM-{v.year}</p>
                    </div>
                  </div>
                );
              },
            },
            {
              header: "Plate",
              accessorKey: "plate_number",
              meta: { width: 130 } as ColumnMeta,
              cell: ({ row }) => (
                <span className="text-sm font-semibold text-[var(--color-ink)] font-mono">
                  {formatPlate(row.original.plate_number)}
                </span>
              ),
            },
            {
              header: "Rate",
              accessorKey: "daily_rate",
              meta: { width: 130, align: "right" } as ColumnMeta,
              cell: ({ row }) => (
                <span className="text-sm font-semibold text-[var(--color-ink)] tabular-nums">
                  KES {Number(row.original.daily_rate).toLocaleString()}
                </span>
              ),
            },
            {
              header: "Status",
              accessorKey: "status",
              meta: { width: 130 } as ColumnMeta,
              cell: ({ row }) => {
                const v = row.original;
                return <VehicleStatusPill status={v.status} isArchived={v.is_archived} />;
              },
            },
            {
              header: "Mileage",
              accessorKey: "current_mileage",
              meta: { width: 130, align: "right" } as ColumnMeta,
              cell: ({ row }) => (
                <span className="font-mono text-sm text-[var(--color-ink)] tabular-nums">
                  {row.original.current_mileage.toLocaleString()} KM
                </span>
              ),
            },
            {
              header: "Next Service",
              accessorKey: "next_service_km",
              meta: { width: 130, align: "right" } as ColumnMeta,
              cell: ({ row }) => (
                <span className="font-mono text-sm text-[var(--color-ink-muted)] tabular-nums">
                  {row.original.next_service_km ? `${row.original.next_service_km.toLocaleString()} KM` : "—"}
                </span>
              ),
            },
          ]}
          rowActions={getVehicleActions}
          getRowId={(v) => v.id}
          loading={loading}
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={filteredVehicles.length}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
          viewMode="desktop"
        />
      )}
    </div>
  );
}
