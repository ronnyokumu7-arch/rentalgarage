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
import { formatDateShort } from "./constants";
import StatusBadge from "@/components/ui/StatusBadge";
import { statusOf, BOOKING_STATUS, AVATAR_TONE } from "@/lib/status";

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

function firstInitials(firstName?: string | null, lastName?: string | null): string {
  const a = (firstName || "").trim()[0] || "";
  const b = (lastName || "").trim()[0] || "";
  return (a + b).toUpperCase() || "?";
}

function ClientCell({ client, fallbackId, onOpen }: { client?: Client; fallbackId: number; onOpen: () => void }) {
  const first = (client?.first_name || getClientDisplayName(client?.full_name || "").split(" ")[0] || "").trim();
  const last = client?.last_name || "";
  const initials = firstInitials(first, last);
  const name = first || `Client #${fallbackId}`;

  const tooltipParts = [client?.full_name, client?.email, client?.phone].filter(Boolean) as string[];
  const tooltip = tooltipParts.length > 0 ? tooltipParts.join("\n") : undefined;

  return (
    <div className="flex items-center justify-end gap-2.5 min-w-0" title={tooltip}>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onOpen();
        }}
        className="text-sm font-medium text-[var(--color-ink)] truncate hover:text-[var(--color-primary)] transition-colors text-left"
      >
        {name}
      </button>
      <div className="w-7 h-7 rounded-full bg-[var(--color-surface-hover)] border border-[var(--color-surface-border)] flex items-center justify-center text-[var(--color-ink-subtle)] flex-shrink-0 overflow-hidden text-2xs font-bold">
        {client?.avatar_image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={client.avatar_image} alt={name} className="w-full h-full object-cover" />
        ) : (
          initials
        )}
      </div>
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
}: BookingsListDesktopProps) {
  const router = useRouter();
  const fullCtx: BookingActionsContext = { ...actionsCtx, routerPush: (h) => router.push(h) };
  const getRowActions = (b: Booking) => getBookingActions(b, fullCtx);

  const columns = [
    /* 1. Booking — fixed 200px */
    {
      header: "Booking",
      accessorKey: "booking_number",
      meta: { width: 200 } as ColumnMeta,
      cell: ({ row }: { row: { original: Booking } }) => {
        const booking = row.original;
        // The avatar takes the booking status colour, the same as its Status pill.
        const status = statusOf(BOOKING_STATUS, booking.status);
        return (
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-9 h-9 rounded-full border flex items-center justify-center flex-shrink-0 transition-colors ${AVATAR_TONE[status.tone]}`}
              title={status.label}
            >
              <CalendarDays size={16} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  router.push(`/dashboard/bookings/${booking.id}`);
                }}
                className="text-sm font-semibold text-[var(--color-ink)] truncate hover:text-[var(--color-primary)] transition-colors text-left"
              >
                {booking.booking_number || `BK-${booking.id}`}
              </button>
            </div>
          </div>
        );
      },
    },
    /* 2. Rental Start — fixed 130px */
    {
      header: "Rental Start",
      accessorKey: "start_date",
      meta: { width: 130 } as ColumnMeta,
      cell: ({ row }: { row: { original: Booking } }) => (
        <p className="text-sm font-medium text-[var(--color-ink)] truncate whitespace-nowrap">
          {formatDateShort(row.original.start_date)}
        </p>
      ),
    },
    /* 3. Rental End — flex */
    {
      header: "Rental End",
      accessorKey: "end_date",
      meta: { flex: true, minWidth: 130 } as ColumnMeta,
      cell: ({ row }: { row: { original: Booking } }) => (
        <p className="text-sm font-medium text-[var(--color-ink)] truncate whitespace-nowrap">
          {formatDateShort(row.original.end_date)}
        </p>
      ),
    },
    /* 4. Vehicle — 220px — name link only; tooltip shows plate + year */
    {
      header: "Vehicle",
      accessorKey: "vehicle_id",
      meta: { width: 220 } as ColumnMeta,
      cell: ({ row }: { row: { original: Booking } }) => {
        const vehicle = getVehicle(vehicleMap, row.original.vehicle_id);
        const vehicleId = vehicle?.id ?? row.original.vehicle_id;

        const tooltipParts = [
          vehicle?.plate_number ? formatPlate(vehicle.plate_number) : null,
          vehicle?.year ? `YOM-${vehicle.year}` : null,
        ].filter(Boolean) as string[];
        const tooltip = tooltipParts.length > 0 ? tooltipParts.join("\n") : undefined;

        return (
          <div className="min-w-0" title={tooltip}>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                router.push(`/dashboard/fleet/${vehicleId}`);
              }}
              className="text-sm font-medium text-[var(--color-ink)] truncate hover:text-[var(--color-primary)] transition-colors text-left"
            >
              {vehicle ? `${vehicle.make} ${vehicle.model}` : `Vehicle #${row.original.vehicle_id}`}
            </button>
          </div>
        );
      },
    },
    /* 5. Duration — 260px */
    {
      header: "Duration",
      id: "duration",
      meta: { width: 260 } as ColumnMeta,
      cell: ({ row }: { row: { original: Booking } }) => <DurationCell booking={row.original} />,
    },
    /* 6. Booking Status — 130px — pill (with icons) */
    {
      header: "Booking Status",
      accessorKey: "status",
      meta: { width: 150 } as ColumnMeta,
      cell: ({ row }: { row: { original: Booking } }) => (
        <StatusBadge {...statusOf(BOOKING_STATUS, row.original.status)} />
      ),
    },
    /* 7. Amount — 130px, right-aligned — plain KES text */
    {
      header: "Amount",
      accessorKey: "total_amount",
      meta: { width: 130, align: "right" } as ColumnMeta,
      cell: ({ row }: { row: { original: Booking } }) => (
        <span className="text-sm font-semibold text-[var(--color-ink)] tabular-nums whitespace-nowrap">
          {row.original.currency_code || "KES"} {Number(row.original.total_amount).toLocaleString()}
        </span>
      ),
    },
    /* 8. Client — 180px — far right — name link + avatar; tooltip full info */
    {
      header: "Client",
      accessorKey: "client_id",
      meta: { width: 180, align: "right" } as ColumnMeta,
      cell: ({ row }: { row: { original: Booking } }) => {
        const client = getClient(clientMap, row.original.client_id);
        const clientId = client?.id ?? row.original.client_id;
        return (
          <ClientCell
            client={client}
            fallbackId={row.original.client_id}
            onOpen={() => router.push(`/dashboard/clients/${clientId}`)}
          />
        );
      },
    },
  ];

  return (
    <div className="hidden md:block">
      <DataTable
        data={bookings}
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
