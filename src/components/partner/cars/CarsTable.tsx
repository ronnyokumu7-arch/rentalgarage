// src/components/partner/cars/CarsTable.tsx
// The partner's cars as a table on wide screens (phones get CarCard). Built on the shared DataTable.
// Clicking a row opens that car's page.
"use client";

import { useMemo } from "react";
import { useRouter } from "next/navigation";
import type { ColumnDef } from "@tanstack/react-table";
import { CarProfile, MapPin } from "@phosphor-icons/react";
import StatusBadge from "@/components/ui/StatusBadge";
import DataTable from "@/components/ui/DataTable";
import PlateBadge from "@/components/partner/shared/PlateBadge";
import { CAR_STATE, dueBackText, formatDay, money } from "@/lib/partner/format";
import { per } from "@/lib/partner/pay";
import type { PortalCar } from "@/lib/partner/types";
import TableLink from "@/components/ui/TableLink";
import { COL, flexCol } from "@/components/ui/tableColumns";

function CarCell({ car }: { car: PortalCar }) {
  return (
    <div className="flex min-w-0 items-center gap-3 py-1">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-ui bg-primary-subtle text-primary">
        <CarProfile size={20} weight="duotone" aria-hidden="true" />
      </div>
      <div className="min-w-0 flex flex-col">
        <TableLink href={`/partner/cars/${car.vehicle_id}`}>
          {car.make} {car.model}
        </TableLink>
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
  return <StatusBadge label={state.label} tone={state.tone} size="sm" pulse={car.state === "on_trip"} />;
}

function RightNowCell({ car }: { car: PortalCar }) {
  const trip = car.current_trip;
  if (car.state === "on_trip" && trip) {
    const due = dueBackText(trip.due_back_at);
    return (
      <p className="flex min-w-0 items-center gap-1.5 text-sm text-ink-secondary">
        <MapPin size={14} weight="fill" aria-hidden="true" className="shrink-0 text-success" />
        <span className="truncate">
          {trip.destination ?? "Out with a client"}
          {due && <span className="text-ink-muted"> · {due}</span>}
        </span>
      </p>
    );
  }
  return <p className="truncate text-sm text-ink-muted">{CAR_STATE[car.state].line}</p>;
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
      {
        id: "car",
        header: "Car",
        cell: ({ row }) => <CarCell car={row.original} />,
        meta: flexCol(220),
      },
      { id: "status", header: "Status", cell: ({ row }) => <StatusCell car={row.original} />, meta: COL.status },
      { id: "now", header: "Right now", cell: ({ row }) => <RightNowCell car={row.original} />, meta: { width: 240 } },
      {
        id: "rate",
        header: "Your rate",
        cell: ({ row }) => (
          <div className="flex flex-col items-end">
            <span className="text-sm tabular-nums text-ink-secondary">{money(row.original.daily_rate)}</span>
            <span className="text-xs text-ink-muted">{per(row.original.rate_type)}</span>
          </div>
        ),
        meta: { align: "right", width: 150 },
      },
      {
        // This cycle on top, all time underneath.
        id: "cycle",
        header: "Earned",
        cell: ({ row }) => (
          <div className="flex flex-col items-end">
            {amount(row.original.earned_this_cycle, true)}
            <span className="whitespace-nowrap text-xs tabular-nums text-ink-muted">
              {money(row.original.earned_total)} all time
            </span>
          </div>
        ),
        meta: { align: "right", width: 170 },
      },
      {
        id: "trips",
        header: "Trips",
        cell: ({ row }) => <span className="text-sm tabular-nums text-ink-secondary">{row.original.trips_total}</span>,
        // The partner portal's table is narrower than the agency's: shown once it fits.
        meta: { ...COL.count, hideBelow: 1020 },
      },
      {
        id: "since",
        header: "With agency since",
        cell: ({ row }) => (
          <span className="whitespace-nowrap text-xs text-ink-muted">{formatDay(row.original.with_partner_since)}</span>
        ),
        meta: { align: "right", width: 150, hideBelow: 1170 },
      },
    ],
    []
  );

  return (
    <DataTable
      data={cars}
      columns={columns}
      getRowId={(c) => c.vehicle_id}
      enableSorting={false}
      rowActionsTrigger="none"
      density="comfortable"
      onRowClick={(car) => router.push(`/partner/cars/${car.vehicle_id}`)}
    />
  );
}
