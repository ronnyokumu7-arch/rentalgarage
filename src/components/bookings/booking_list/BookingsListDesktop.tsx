// src/components/bookings/booking_list/BookingsListDesktop.tsx
"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { CalendarDots as CalendarDays } from "@phosphor-icons/react/ssr";
import DataTable, { ColumnMeta } from "@/components/ui/DataTable";
import { getClientDisplayName } from "@/lib/client-name";
import { formatPlate } from "@/lib/fleet/constants";
import type { Booking, Client, Vehicle } from "@/lib/types";
import { getBookingActions, type BookingActionsContext } from "./getBookingActions";
import StatusBadge from "@/components/ui/StatusBadge";
import { statusOf, BOOKING_STATUS, AVATAR_TONE } from "@/lib/status";
import TableLink from "@/components/ui/TableLink";
import { COL, HIDE_BELOW, flexCol } from "@/components/ui/tableColumns";
import { format } from "date-fns";

/* ──────────────────────────────────────────────────────────────────────
   Duration helpers
────────────────────────────────────────────────────────────────────── */

/** "2 days 1 hr" | "8 days 12 hrs" | "4 hrs 12 min" | "12 min" | "< 1 min" */
function formatDuration(ms: number): string {
  if (ms < 60_000) return "< 1 min";
  const totalMin = Math.floor(ms / 60_000);
  const days = Math.floor(totalMin / 1440);
  const hours = Math.floor((totalMin % 1440) / 60);
  const minutes = totalMin % 60;

  const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
  const hrLabel = (n: number) => (n === 1 ? "hr" : "hrs");

  if (days > 0) {
    return hours > 0 ? `${plural(days, "day")} ${hours} ${hrLabel(hours)}` : plural(days, "day");
  }
  if (hours > 0) {
    return minutes > 0 ? `${hours} ${hrLabel(hours)} ${minutes} min` : `${hours} ${hrLabel(hours)}`;
  }
  return `${minutes} min`;
}

/** Live counter for active trips — amber dot, "Completed <time>", ticks every 30s. */
function LiveDuration({ startMs }: { startMs: number }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);
  return (
    <span className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--color-ink)] tabular-nums whitespace-nowrap">
      <span className="w-1.5 h-1.5 rounded-full bg-amber-500 flex-shrink-0" />
      Completed {formatDuration(now - startMs)}
    </span>
  );
}

function DurationCell({ booking }: { booking: Booking }) {
  const startISO = booking.pickup_at ?? booking.start_date;
  if (!startISO) return <span className="text-[var(--color-ink-subtle)]">—</span>;
  const start = new Date(startISO).getTime();

  if (booking.status === "completed") {
    const endISO = booking.actual_return_at ?? booking.end_date;
    if (!endISO) return <span className="text-[var(--color-ink-subtle)]">—</span>;
    const ms = new Date(endISO).getTime() - start;
    if (!isFinite(ms) || ms < 0) return <span className="text-[var(--color-ink-subtle)]">—</span>;
    return (
      <span className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--color-ink-muted)] tabular-nums whitespace-nowrap">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 flex-shrink-0" />
        Completed {formatDuration(ms)}
      </span>
    );
  }

  if (booking.status === "active") {
    return <LiveDuration startMs={start} />;
  }

  return <span className="text-[var(--color-ink-subtle)]">—</span>;
}

/* ──────────────────────────────────────────────────────────────────────
   Client cell — first name link + avatar, right-aligned; tooltip full info
────────────────────────────────────────────────────────────────────── */

function ClientLine({ client, fallbackId }: { client?: Client; fallbackId: number }) {
  const name = (client?.full_name && getClientDisplayName(client.full_name)) || `Client #${fallbackId}`;
  const tooltip = [client?.full_name, client?.email, client?.phone].filter(Boolean).join("\n") || undefined;
  return (
    <TableLink
      variant="contact"
      href={`/dashboard/clients/${client?.id ?? fallbackId}`}
      title={tooltip}
      className="text-xs"
    >
      {name}
    </TableLink>
  );
}

/* ──────────────────────────────────────────────────────────────────────
   Dates cell — "23 Nov → 25 Dec" over "2026 · 32 days"
────────────────────────────────────────────────────────────────────── */

const DAY_MS = 86_400_000;

function DatesCell({ booking }: { booking: Booking }) {
  const start = booking.start_date ? new Date(booking.start_date) : null;
  const end = booking.end_date ? new Date(booking.end_date) : null;
  if (!start || !end || isNaN(start.getTime()) || isNaN(end.getTime()))
    return <span className="text-ink-subtle">—</span>;
  const days = Math.max(1, Math.round((end.getTime() - start.getTime()) / DAY_MS));
  const years =
    start.getFullYear() === end.getFullYear()
      ? `${start.getFullYear()}`
      : `${start.getFullYear()} → ${end.getFullYear()}`;
  return (
    <div className="flex min-w-0 flex-col">
      <span className="truncate text-sm font-medium text-ink-primary tabular-nums">
        {format(start, "d MMM")} → {format(end, "d MMM")}
      </span>
      <span className="truncate text-xs text-ink-muted tabular-nums">
        {years} · {days} {days === 1 ? "day" : "days"}
      </span>
    </div>
  );
}

/* ──────────────────────────────────────────────────────────────────────
   Props
────────────────────────────────────────────────────────────────────── */

interface BookingsListDesktopProps {
  bookings: Booking[];
  clientMap: Map<number, Client>;
  vehicleMap: Map<number, Vehicle>;
  loading: boolean;
  currentPage: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  setCurrentPage: (p: number) => void;
  actionsCtx: Omit<BookingActionsContext, "routerPush">;
  highlightId?: number | null;
}

const getClient = (map: Map<number, Client>, id: number) => map.get(id) || map.get(Number(id));
const getVehicle = (map: Map<number, Vehicle>, id: number) => map.get(id) || map.get(Number(id));

export default function BookingsListDesktop({
  bookings,
  clientMap,
  vehicleMap,
  loading,
  currentPage,
  totalPages,
  totalItems,
  pageSize,
  setCurrentPage,
  actionsCtx,
  highlightId = null,
}: BookingsListDesktopProps) {
  const router = useRouter();
  const fullCtx: BookingActionsContext = { ...actionsCtx, routerPush: (h) => router.push(h) };
  const getRowActions = (b: Booking) => getBookingActions(b, fullCtx);

  const columns = [
    /* 1. Booking — fixed: reference, client underneath */
    {
      header: "Booking",
      accessorKey: "booking_number",
      meta: { width: 230 } as ColumnMeta,
      cell: ({ row }: { row: { original: Booking } }) => {
        const booking = row.original;
        // The avatar takes the booking status colour, the same as its Status pill.
        const status = statusOf(BOOKING_STATUS, booking.status);
        const client = getClient(clientMap, booking.client_id);
        return (
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-9 h-9 rounded-full border flex items-center justify-center flex-shrink-0 transition-colors ${AVATAR_TONE[status.tone]}`}
              title={status.label}
            >
              <CalendarDays size={16} aria-hidden="true" />
            </div>
            <div className="flex min-w-0 flex-col">
              <TableLink href={`/dashboard/bookings/${booking.id}`}>
                {booking.booking_number || `BK-${booking.id}`}
              </TableLink>
              <ClientLine client={client} fallbackId={booking.client_id} />
            </div>
          </div>
        );
      },
    },
    /* 2. Vehicle — stretches: make & model, plate underneath */
    {
      header: "Vehicle",
      accessorKey: "vehicle_id",
      meta: flexCol(200),
      cell: ({ row }: { row: { original: Booking } }) => {
        const vehicle = getVehicle(vehicleMap, row.original.vehicle_id);
        const vehicleId = vehicle?.id ?? row.original.vehicle_id;
        return (
          <div className="flex min-w-0 flex-col">
            <TableLink href={`/dashboard/fleet/${vehicleId}`}>
              {vehicle ? `${vehicle.make} ${vehicle.model}` : `Vehicle #${row.original.vehicle_id}`}
            </TableLink>
            {vehicle?.plate_number && (
              <span className="truncate font-mono text-xs text-ink-muted">
                {formatPlate(vehicle.plate_number)}
                {vehicle.year ? ` · ${vehicle.year}` : ""}
              </span>
            )}
          </div>
        );
      },
    },
    /* 3. Dates — "23 Nov → 25 Dec", year and length underneath */
    {
      header: "Dates",
      accessorKey: "start_date",
      meta: { ...COL.dateRange, width: 190 } as ColumnMeta,
      cell: ({ row }: { row: { original: Booking } }) => <DatesCell booking={row.original} />,
    },
    /* 4. Duration — time on the road; hides first on a narrow table */
    {
      header: "Duration",
      id: "duration",
      meta: { width: 240, hideBelow: HIDE_BELOW.laptop } as ColumnMeta,
      cell: ({ row }: { row: { original: Booking } }) => <DurationCell booking={row.original} />,
    },
    /* 5. Status — pill */
    {
      header: "Status",
      accessorKey: "status",
      meta: COL.status,
      cell: ({ row }: { row: { original: Booking } }) => (
        <StatusBadge {...statusOf(BOOKING_STATUS, row.original.status)} />
      ),
    },
    /* 6. Amount — right */
    {
      header: "Amount",
      accessorKey: "total_amount",
      meta: COL.money,
      cell: ({ row }: { row: { original: Booking } }) => (
        <span className="text-sm font-semibold text-[var(--color-ink)] tabular-nums whitespace-nowrap">
          {row.original.currency_code || "KES"} {Number(row.original.total_amount).toLocaleString()}
        </span>
      ),
    },
  ];

  return (
    <div className="hidden md:block">
      <DataTable
        data={bookings}
        highlightRowId={highlightId}
        columns={columns}
        rowActions={getRowActions}
        getRowId={(booking) => booking.id}
        loading={loading}
        currentPage={currentPage}
        totalPages={totalPages}
        totalItems={totalItems}
        pageSize={pageSize}
        onPageChange={setCurrentPage}
        viewMode="desktop"
      />
    </div>
  );
}
