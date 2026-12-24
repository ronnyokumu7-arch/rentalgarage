// src/components/partner/trips/TripsTable.tsx
// Trips as a table on wide screens (phones get TripCard). Built on the shared DataTable.
"use client";

import { useMemo } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { ArrowRight, Info } from "@phosphor-icons/react";
import StatusBadge from "@/components/ui/StatusBadge";
import DataTable from "@/components/ui/DataTable";
import PlateBadge from "@/components/partner/shared/PlateBadge";
import { TRIP_STATUS, dueBackText, money, shortDateTime } from "@/lib/partner/format";
import type { PortalTrip } from "@/lib/partner/types";
import TableLink from "@/components/ui/TableLink";
import { flexCol } from "@/components/ui/tableColumns";

function StatusCell({ trip }: { trip: PortalTrip }) {
  const status = TRIP_STATUS[trip.status];
  return <StatusBadge label={status.label} tone={status.tone} size="sm" pulse={trip.status === "active"} />;
}

function TripCell({ trip }: { trip: PortalTrip }) {
  return (
    <div className="min-w-0 py-1">
      <p className="truncate text-sm font-semibold text-ink-primary">{trip.destination ?? "Trip"}</p>
      {trip.end_note && (
        <p className="mt-1 flex items-center gap-1.5 text-xs text-ink-muted" title={trip.end_note}>
          <Info size={13} weight="bold" aria-hidden="true" className="shrink-0 text-info" />
          <span className="truncate">{trip.end_note}</span>
        </p>
      )}
    </div>
  );
}

function CarCell({ trip }: { trip: PortalTrip }) {
  if (!trip.plate_number) return <span className="text-xs text-ink-muted">Former car</span>;
  // Name on top, plate underneath, so neither is cut off.
  return (
    <div className="flex min-w-0 flex-col items-start gap-1">
      {trip.car_name &&
        (trip.vehicle_id ? (
          <TableLink href={`/partner/cars/${trip.vehicle_id}`}>{trip.car_name}</TableLink>
        ) : (
          <span className="truncate text-sm text-ink-muted">{trip.car_name}</span>
        ))}
      <PlateBadge plate={trip.plate_number} />
    </div>
  );
}

function DatesCell({ trip }: { trip: PortalTrip }) {
  const end = trip.ended_at ?? trip.due_back_at;
  const due = trip.status === "active" ? dueBackText(trip.due_back_at) : null;
  return (
    <div className="text-xs text-ink-secondary">
      <p className="flex items-center gap-1.5 whitespace-nowrap">
        {shortDateTime(trip.started_at)}
        {end && (
          <>
            <ArrowRight size={12} aria-hidden="true" className="text-ink-faint" />
            {trip.ended_at ? "" : "due "}
            {shortDateTime(end)}
          </>
        )}
      </p>
      {due && <p className="mt-0.5 font-semibold text-ink-primary">{due}</p>}
    </div>
  );
}

export default function TripsTable({ trips }: { trips: PortalTrip[] }) {
  const columns = useMemo<ColumnDef<PortalTrip>[]>(
    () => [
      {
        id: "trip",
        header: "Trip",
        cell: ({ row }) => <TripCell trip={row.original} />,
        meta: flexCol(200),
      },
      { id: "car", header: "Car", cell: ({ row }) => <CarCell trip={row.original} />, meta: { width: 220 } },
      { id: "dates", header: "When", cell: ({ row }) => <DatesCell trip={row.original} />, meta: { width: 215 } },
      { id: "status", header: "Status", cell: ({ row }) => <StatusCell trip={row.original} />, meta: { width: 140 } },
      {
        // What the trip earned, the days it was paid for underneath.
        id: "earned",
        header: "You earned",
        cell: ({ row }) =>
          row.original.rate_type === "monthly" ? (
            <span className="text-sm text-ink-muted">In your monthly pay</span>
          ) : (
            <div className="flex flex-col items-end">
              <span className="text-sm font-bold tabular-nums text-success-text">+{money(row.original.earned)}</span>
              <span className="whitespace-nowrap text-xs text-ink-muted">
                <span className="tabular-nums">{row.original.days_earned}</span>{" "}
                {row.original.status === "active"
                  ? "days so far"
                  : row.original.days_earned === 1
                    ? "day paid"
                    : "days paid"}
              </span>
            </div>
          ),
        meta: { align: "right", width: 150 },
      },
    ],
    []
  );

  return (
    <DataTable
      data={trips}
      columns={columns}
      getRowId={(t) => t.id}
      enableSorting={false}
      rowActionsTrigger="none"
      density="comfortable"
    />
  );
}
