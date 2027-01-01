// src/components/fleet/DesktopFleetList.tsx
"use client";

import type { FleetFilter } from "@/hooks/fleet/useFleetList";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  Car,
  Archive,
  Shield,
  Funnel as Filter,
  Prohibit as Ban,
  Wrench,
  CarProfile as CarFront,
  ShareNetwork,
} from "@phosphor-icons/react/ssr";
import DataTable, { RowAction, ColumnMeta } from "@/components/ui/DataTable";
import { COL } from "@/components/ui/tableColumns";
import ListToolbar, { ToolbarMetric } from "@/components/ui/ListToolbar";
import StatusBadge from "@/components/ui/StatusBadge";
import { AVATAR_TONE, vehicleStatus } from "@/lib/status";
import { formatPlate } from "@/lib/fleet/constants";
import { bodyAndSeats } from "@/lib/fleet/body-types";
import type { Vehicle, VehicleStatus, Booking } from "@/lib/types";
import TableLink from "@/components/ui/TableLink";
import PrimaryActionButton from "@/components/ui/PrimaryActionButton";
import Button from "@/components/ui/Button";
import ShareCarSheet from "@/components/fleet/share/ShareCarSheet";
import ShareCatalogueSheet from "@/components/fleet/share/ShareCatalogueSheet";
import { useVehiclePhotos } from "@/hooks/vehicle-profile/useVehiclePhotos";
import { hasFeature } from "@/lib/plans/features";
import { isShareable } from "@/lib/car-share/format";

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

/** Mileage — no comma, no space before unit: 125000 → "125000KM" */
const formatMileage = (km: number) => `${km}KM`;

/** Rental cost — number + /unit, no currency badge. e.g. "2,500/day" */
function CurrencyAmount({ amount, per }: { amount: number | string | null | undefined; per?: string }) {
  const n = typeof amount === "string" ? parseFloat(amount) : amount;
  const value = Number(n ?? 0);
  return (
    <span className="inline-flex items-center gap-1 tabular-nums">
      <span className="text-sm font-semibold text-[var(--color-ink)]">{value.toLocaleString()}</span>
      {per && <span className="text-xs font-medium text-[var(--color-ink-muted)]">/{per}</span>}
    </span>
  );
}

/* ──────────────────────────────────────────────────────────────────────
   Props
────────────────────────────────────────────────────────────────────── */

interface DesktopFleetListProps {
  loading: boolean;
  search: string;
  setSearch: (v: string) => void;
  statusFilter: FleetFilter;
  setStatusFilter: (v: FleetFilter) => void;
  /** Needs Attention groups to offer in the Status filter (only those with cars). */
  attentionOptions?: { label: string; value: FleetFilter; count: number }[];
  currentPage: number;
  setCurrentPage: (p: number) => void;
  pageSize: number;
  totalPages: number;
  filteredVehicles: Vehicle[];
  paginatedVehicles: Vehicle[];
  /** Every car (not just the filtered ones), so the counts hold while filtering. */
  vehicles: Vehicle[];
  totalVehicles: number;
  availableVehicles: number;
  rentedVehicles: number;
  mileageDueCount: number;
  activeRentals: Record<number, Booking>;
  setGarageVehicle: (v: Vehicle | null) => void;
  setGarageModalOpen: (open: boolean) => void;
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
  attentionOptions = [],
  currentPage,
  setCurrentPage,
  pageSize,
  totalPages,
  filteredVehicles,
  paginatedVehicles,
  vehicles,
  totalVehicles: _totalVehicles,
  availableVehicles,
  rentedVehicles,
  setGarageVehicle,
  setGarageModalOpen,
  handleStatusAction,
  handleArchive,
  handleRetire,
  onAddVehicle,
}: DesktopFleetListProps) {
  const router = useRouter();

  const garageCount = useMemo(() => vehicles.filter((v) => v.status === "maintenance").length, [vehicles]);
  // Same rule as the "Needs Attention" filter: awaiting activation or a mileage update.
  const needsAttentionCount = useMemo(
    () => vehicles.filter((v) => v.status === "pending_activation" || v.mileage_due === true).length,
    [vehicles]
  );

  // Badges for the shared ListToolbar; each one filters the table.
  const metrics: ToolbarMetric[] = [
    { label: "Available", value: availableVehicles, tone: "success", filter: "available" },
    { label: "Rented", value: rentedVehicles, tone: "brand", filter: "rented" },
    { label: "Garage", value: garageCount, tone: "warning", filter: "maintenance" },
  ];

  // ✅ Filter options for the shared ListToolbar
  const filterOptions: { label: string; value: FleetFilter; count: number }[] = [
    ...FLEET_FILTER_OPTIONS.filter((opt) => opt.value !== "").map((opt) => ({
      ...opt,
      count: vehicles.filter((vehicle) => vehicle.status === opt.value).length,
    })),
    { label: "Needs Attention", value: "needs_attention", count: needsAttentionCount },
    ...attentionOptions,
  ];

  const [sharingCar, setSharingCar] = useState<Vehicle | null>(null);
  const [sharingCatalogue, setSharingCatalogue] = useState(false);
  const canShareCars = hasFeature("car_share_link");
  const canShareCatalogue = hasFeature("car_catalogue");

  const getVehicleActions = (vehicle: Vehicle): RowAction<Vehicle>[] => {
    const actions: RowAction<Vehicle>[] = [
      {
        label: "Vehicle Profile",
        icon: Car,
        onClick: () => router.push(`/dashboard/fleet/${vehicle.id}`),
      },
    ];

    if (canShareCars && isShareable(vehicle)) {
      actions.push({ label: "Share", icon: ShareNetwork, onClick: () => setSharingCar(vehicle) });
    }

    if (vehicle.is_archived) {
      actions.push({
        label: "Restore Vehicle",
        icon: Archive,
        variant: "primary",
        onClick: () => handleStatusAction(vehicle.id, "restore"),
      });
    } else {
      if (vehicle.status === "pending_activation") {
        actions.push({
          label: "Activate Vehicle",
          icon: Shield,
          variant: "primary",
          onClick: () => handleStatusAction(vehicle.id, "activate"),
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
    <div className="hidden md:block bg-[var(--color-surface)] rounded-ui border border-[var(--color-surface-border)] shadow-[var(--shadow-card)] overflow-hidden animate-in fade-in animate-duration-300">
      {/* ✅ Shared ListToolbar replaces the inline toolbar */}
      <ListToolbar
        metrics={metrics}
        attention={{
          label: "Needs attention",
          value: needsAttentionCount,
          filter: "needs_attention",
          tone: "warning",
        }}
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search make, model, plate..."
        filterId="fleet-status"
        filterLabel="Status"
        filterValue={statusFilter || null}
        onFilterChange={(value) =>
          setStatusFilter((value || "") as FleetFilter)
        }
        filterOptions={filterOptions}
        filterIcon={Filter}
        action={
          <div className="flex items-center gap-2">
            {canShareCatalogue && (
              <Button variant="secondary" icon={ShareNetwork} onClick={() => setSharingCatalogue(true)}>
                Share catalogue
              </Button>
            )}
            <PrimaryActionButton icon={CarFront} onClick={onAddVehicle}>
              Add Vehicle
            </PrimaryActionButton>
          </div>
        }
      />

      {filteredVehicles.length === 0 ? (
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
        <DataTable
          data={paginatedVehicles}
          columns={[
            /* 1. Vehicle — stretches: make & model, body and seats underneath */
            {
              header: "Vehicle",
              accessorKey: "make",
              meta: COL.identityFlex,
              cell: ({ row }) => {
                const v = row.original;

                const tooltipParts = [
                  v.plate_number ? `Plate: ${formatPlate(v.plate_number)}` : null,
                  v.year ? `YOM: ${v.year}` : null,
                ].filter(Boolean) as string[];
                const tooltip = tooltipParts.length > 0 ? tooltipParts.join("\n") : undefined;
                // The avatar takes the car's status colour, the same as its Status pill.
                const status = vehicleStatus(v.status, v.is_archived);

                return (
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-full border flex items-center justify-center shrink-0 transition-colors ${AVATAR_TONE[status.tone]}`}
                      title={status.label}
                    >
                      <Car size={16} aria-hidden="true" />
                    </div>
                    <div className="min-w-0 flex flex-col">
                      <TableLink href={`/dashboard/fleet/${v.id}`} title={tooltip}>
                        {v.make} {v.model}
                      </TableLink>
                      <span
                        className={`truncate text-xs ${v.body_type && v.seats ? "text-ink-muted" : "text-warning-text"}`}
                      >
                        {bodyAndSeats(v.body_type, v.seats) ?? "Body type & seats not set"}
                      </span>
                    </div>
                  </div>
                );
              },
            },
            /* 2. Plate */
            {
              header: "Plate",
              accessorKey: "plate_number",
              meta: COL.ref,
              cell: ({ row }) => (
                <span className="text-sm font-semibold text-[var(--color-ink)] font-mono">
                  {formatPlate(row.original.plate_number)}
                </span>
              ),
            },
            /* 3. Mileage — right */
            {
              header: "Mileage",
              accessorKey: "current_mileage",
              meta: { width: 140, align: "right" } as ColumnMeta,
              cell: ({ row }) => (
                <span className="font-mono text-sm text-[var(--color-ink)] tabular-nums">
                  {formatMileage(row.original.current_mileage)}
                </span>
              ),
            },
            /* 4. Next service — right */
            {
              header: "Next Service",
              accessorKey: "next_service_km",
              meta: { width: 140, align: "right" } as ColumnMeta,
              cell: ({ row }) => (
                <span className="font-mono text-sm text-[var(--color-ink-muted)] tabular-nums">
                  {row.original.next_service_km ? formatMileage(row.original.next_service_km) : "—"}
                </span>
              ),
            },
            /* 5. Status — icon + text (no pill) */
            {
              header: "Status",
              accessorKey: "status",
              meta: COL.status,
              cell: ({ row }) => {
                const v = row.original;
                return <StatusBadge look="label" {...vehicleStatus(v.status, v.is_archived)} />;
              },
            },
            /* 6. Daily rate — right — 2,500/day (no KES) */
            {
              header: "Daily Rate",
              accessorKey: "daily_rate",
              meta: COL.money,
              cell: ({ row }) => <CurrencyAmount amount={row.original.daily_rate} per="day" />,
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

      {sharingCar && <ShareCarWindow key={sharingCar.id} vehicle={sharingCar} onClose={() => setSharingCar(null)} />}
      <ShareCatalogueSheet desktop open={sharingCatalogue} onClose={() => setSharingCatalogue(false)} />
    </div>
  );
}

/** "Share this car" as a window, with the car's cover photo loaded for the preview. */
function ShareCarWindow({ vehicle, onClose }: { vehicle: Vehicle; onClose: () => void }) {
  const { photos } = useVehiclePhotos(vehicle.id);
  return <ShareCarSheet desktop vehicle={vehicle} coverUrl={photos?.[0]?.url} onClose={onClose} />;
}
