// src/components/bookings/booking_list/BookingsListDesktop.tsx
"use client";

import { useRouter } from "next/navigation";
import { CalendarDots as CalendarDays } from "@phosphor-icons/react/ssr";
import DataTable, { ColumnMeta } from "@/components/ui/DataTable";
import { formatPlate } from "@/lib/fleet/constants";
import type { Booking, Client, Vehicle } from "@/lib/types";
import { listPrice } from "@/lib/booking-detail/money";
import { getBookingActions, type BookingActionsContext } from "./getBookingActions";
import { flexCol } from "@/components/ui/tableColumns";
import StatusBadge from "@/components/ui/StatusBadge";
import { statusOf, BOOKING_STATUS, AVATAR_TONE } from "@/lib/status";
import TableLink from "@/components/ui/TableLink";
import { format } from "date-fns";

/* ──────────────────────────────────────────────────────────────────────
   Cells. One line each: every detail has its own column, nothing stacks.
────────────────────────────────────────────────────────────────────── */

const Dash = () => <span className="text-ink-subtle">—</span>;

/** "25/12/2026"; the weekday and time are in the tooltip. */
function DateCell({ iso }: { iso?: string | null }) {
  const d = iso ? new Date(iso) : null;
  if (!d || isNaN(d.getTime())) return <Dash />;
  return (
    <span
      className="text-sm text-[var(--color-ink)] tabular-nums whitespace-nowrap"
      title={format(d, "EEE d MMM yyyy, HH:mm")}
    >
      {format(d, "dd/MM/yyyy")}
    </span>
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

  // Every column but Client is as narrow as its widest content plus padding (measured:
  // a 7-digit amount, "KDA 123A", "Completed"); Client takes the rest. Dates get ~20px
  // extra, as the live font draws them wider than measured. 815px fixed + Client's 200
  // fits a 1280px screen's table.
  const columns = [
    {
      header: "Booking",
      accessorKey: "booking_number",
      meta: { width: 190 } as ColumnMeta,
      cell: ({ row }: { row: { original: Booking } }) => {
        const booking = row.original;
        // The avatar takes the booking status colour, the same as its Status label.
        const status = statusOf(BOOKING_STATUS, booking.status);
        return (
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-8 h-8 rounded-full border flex items-center justify-center flex-shrink-0 transition-colors ${AVATAR_TONE[status.tone]}`}
              title={status.label}
            >
              <CalendarDays size={15} aria-hidden="true" />
            </div>
            {/* A block wrapper: the link aligns itself to the top inside a flex row. */}
            <div className="min-w-0">
              <TableLink href={`/dashboard/bookings/${booking.id}`}>
                {booking.booking_number || `BK-${booking.id}`}
              </TableLink>
            </div>
          </div>
        );
      },
    },
    {
      header: "Client",
      accessorKey: "client_id",
      meta: flexCol(200),
      cell: ({ row }: { row: { original: Booking } }) => {
        const client = getClient(clientMap, row.original.client_id);
        const id = client?.id ?? row.original.client_id;
        const name = client?.full_name || `Client #${id}`;
        const tooltip = [client?.full_name, client?.email, client?.phone].filter(Boolean).join("\n") || undefined;
        return (
          <TableLink href={`/dashboard/clients/${id}`} title={tooltip}>
            {name}
          </TableLink>
        );
      },
    },
    /* The plate stands for the car; make, model and year are in the tooltip. */
    {
      header: "Vehicle",
      accessorKey: "vehicle_id",
      meta: { width: 115 } as ColumnMeta,
      cell: ({ row }: { row: { original: Booking } }) => {
        const vehicle = getVehicle(vehicleMap, row.original.vehicle_id);
        const id = vehicle?.id ?? row.original.vehicle_id;
        const tooltip = vehicle
          ? [`${vehicle.make} ${vehicle.model}`, vehicle.year].filter(Boolean).join(" · ")
          : undefined;
        return (
          <TableLink href={`/dashboard/fleet/${id}`} title={tooltip} className="font-mono">
            {vehicle?.plate_number ? formatPlate(vehicle.plate_number) : `Vehicle #${id}`}
          </TableLink>
        );
      },
    },
    {
      header: "Pickup",
      accessorKey: "start_date",
      meta: { width: 135 } as ColumnMeta,
      cell: ({ row }: { row: { original: Booking } }) => <DateCell iso={row.original.start_date} />,
    },
    {
      header: "Return",
      accessorKey: "end_date",
      meta: { width: 135 } as ColumnMeta,
      cell: ({ row }: { row: { original: Booking } }) => <DateCell iso={row.original.end_date} />,
    },
    {
      header: "Status",
      accessorKey: "status",
      meta: { width: 115 } as ColumnMeta,
      cell: ({ row }: { row: { original: Booking } }) => (
        // A flex box centres it: on its own the label lines up by its icon's bottom and sits high.
        <div className="flex items-center">
          <StatusBadge look="label" {...statusOf(BOOKING_STATUS, row.original.status)} />
        </div>
      ),
    },
    /* Shillings for now; the currency goes in the header until there is a currency setting. */
    {
      header: "Amount (KES)",
      accessorKey: "total_amount",
      meta: { width: 125, align: "right" } as ColumnMeta,
      cell: ({ row }: { row: { original: Booking } }) => (
        <span className="text-sm font-semibold text-[var(--color-ink)] tabular-nums whitespace-nowrap">
          {listPrice(row.original).toLocaleString()}
        </span>
      ),
    },
  ];

  // Same empty card as the fleet list, so a search with no results never leaves a bare header row.
  if (!loading && totalItems === 0) {
    return (
      <div className="hidden md:block p-12 text-center">
        <div className="w-16 h-16 rounded-ui bg-[var(--color-surface-hover)] border border-[var(--color-surface-border)] flex items-center justify-center mx-auto mb-4">
          <CalendarDays size={24} className="text-[var(--color-ink-subtle)]" aria-hidden="true" />
        </div>
        <h3 className="text-base font-bold text-[var(--color-ink)] mb-2">No bookings found</h3>
        <p className="text-sm text-[var(--color-ink-muted)]">
          Try a different search or status, or create a new booking.
        </p>
      </div>
    );
  }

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
