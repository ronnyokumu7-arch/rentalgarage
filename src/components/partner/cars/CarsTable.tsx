// src/components/partner/cars/CarsTable.tsx
// The partner's cars as a table on wide screens (phones get CarCard). Built on the shared DataTable.
// Clicking a row opens that car's trips.
"use client";

import { useMemo } from "react";
import { useRouter } from "next/navigation";
import type { ColumnDef } from "@tanstack/react-table";
import { CarProfile, MapPin } from "@phosphor-icons/react";
import Badge from "@/components/ui/Badge";
import DataTable from "@/components/ui/DataTable";
import PlateBadge from "@/components/partner/shared/PlateBadge";
import { CAR_STATE, dueBackText, formatDay, money } from "@/lib/partner/format";
import type { PortalCar } from "@/lib/partner/types";

function CarCell({ car }: { car: PortalCar }) {
  return (
    <div className="flex min-w-0 items-center gap-3 py-1">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-subtle text-primary">
        <CarProfile size={20} weight="duotone" aria-hidden="true" />
      </div>
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold text-ink-primary">
          {car.make} {car.model}
        </p>
        <div className="mt-1 flex items-center gap-2">
          <PlateBadge plate={car.plate_number} />
          <span className="text-xs text-ink-subtle">{car.year}</span>
        </div>
      </div>
    </div>
  );
}

function StatusCell({ car }: { car: PortalCar }) {
  const state = CAR_STATE[car.state];
  const trip = car.current_trip;
  const onTrip = car.state === "on_trip" && trip;
  const due = onTrip ? dueBackText(trip.due_back_at) : null;
  return (
    <div className="min-w-0">
      <Badge variant={state.variant} size="xs" dot pulse={car.state === "on_trip"}>
        {state.label}
      </Badge>
      {onTrip ? (
        <p className="mt-1 flex min-w-0 items-center gap-1 text-xs text-ink-secondary">
          <MapPin size={13} weight="fill" aria-hidden="true" className="shrink-0 text-success" />
          <span className="truncate">
            {trip.destination ?? "Out with a client"}
            {due && <span className="text-ink-muted"> · {due}</span>}
          </span>
        </p>
      ) : (
        <p className="mt-1 truncate text-xs text-ink-muted">{state.line}</p>
      )}
    </div>
  );
}

const amount = (value: string, strong = false) => (
  <span className={`text-sm tabular-nums ${strong ? "font-bold text-ink-primary" : "text-ink-secondary"}`}>
    {money(value)}
  </span>
);

export default function CarsTable({ cars }: { cars: PortalCar[] }) {
  const router = useRouter();
  const columns = useMemo<ColumnDef<PortalCar>[]>(
    () => [
      { id: "car", header: "Car", cell: ({ row }) => <CarCell car={row.original} />, meta: { flex: true, minWidth: 240 } },
      { id: "status", header: "Right now", cell: ({ row }) => <StatusCell car={row.original} />, meta: { width: 260 } },
      { id: "rate", header: "Per day", cell: ({ row }) => amount(row.original.daily_rate), meta: { align: "right", width: 150 } },
      {
        id: "cycle",
        header: "This cycle",
        cell: ({ row }) => amount(row.original.earned_this_cycle, true),
        meta: { align: "right", width: 160 },
      },
      { id: "total", header: "All time", cell: ({ row }) => amount(row.original.earned_total), meta: { align: "right", width: 170 } },
      {
        id: "trips",
        header: "Trips",
        cell: ({ row }) => <span className="text-sm tabular-nums text-ink-secondary">{row.original.trips_total}</span>,
        meta: { align: "right", width: 90 },
      },
      {
        id: "since",
        header: "With agency since",
        cell: ({ row }) => <span className="whitespace-nowrap text-xs text-ink-muted">{formatDay(row.original.with_partner_since)}</span>,
        meta: { align: "right", width: 170 },
      },
    ],
    [],
  );

  return (
    <DataTable
      data={cars}
      columns={columns}
      getRowId={(c) => c.vehicle_id}
      enableSorting={false}
      rowActionsTrigger="none"
      density="comfortable"
      onRowClick={(car) => router.push(`/partner/trips?car=${car.vehicle_id}`)}
    />
  );
}
