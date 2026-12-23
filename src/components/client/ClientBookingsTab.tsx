"use client";

import { APP_MESSAGES } from "@/lib/app-messages";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { ColumnDef } from "@tanstack/react-table";
import { Calendar } from "@phosphor-icons/react/ssr";
import toast from "@/lib/notifications";
import { bookingsApi } from "@/lib/api/bookings";
import { vehiclesApi } from "@/lib/api/vehicles";
import type { Booking, Vehicle } from "@/lib/types";
import SectionCard from "@/components/ui/SectionCard";
import DataTable from "@/components/ui/DataTable";
import Pagination from "@/components/ui/Pagination";
import StatusBadge from "@/components/ui/StatusBadge";
import { statusOf, BOOKING_STATUS } from "@/lib/status";
import Spinner from "@/components/ui/Spinner";
import EmptyState from "@/components/ui/EmptyState";
import TableLink from "@/components/ui/TableLink";

export default function ClientBookingsTab({ clientId }: { clientId: number }) {
  const router = useRouter();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 5;

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [bookingsData, vehiclesData] = await Promise.all([
          bookingsApi.list({ client_id: clientId }),
          vehiclesApi.list(),
        ]);
        setBookings(bookingsData);
        setVehicles(vehiclesData);
      } catch {
        toast.error(APP_MESSAGES.bookingsLoadFailed);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [clientId]);

  const vehicleMap = new Map(vehicles.map((v) => [v.id, v]));
  const totalPages = Math.ceil(bookings.length / pageSize);
  const paginated = bookings.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const columns: ColumnDef<Booking>[] = [
    {
      accessorKey: "id",
      header: "Booking",
      cell: ({ row }) => (
        <div className="min-w-0 flex flex-col">
          <TableLink href={`/dashboard/bookings/${row.original.id}`}>
            {row.original.booking_number || `BK-${row.original.id}`}
          </TableLink>
          <span className="text-xs text-ink-muted">{new Date(row.original.created_at).toLocaleDateString()}</span>
        </div>
      ),
    },
    {
      accessorKey: "vehicle_id",
      header: "Vehicle",
      cell: ({ row }) => {
        const vehicle = vehicleMap.get(row.original.vehicle_id);
        return (
          <div className="min-w-0 flex flex-col">
            <TableLink href={`/dashboard/fleet/${row.original.vehicle_id}`}>
              {vehicle ? `${vehicle.make} ${vehicle.model}` : `Vehicle #${row.original.vehicle_id}`}
            </TableLink>
            <span className="text-xs text-ink-muted truncate">{vehicle?.plate_number || "No plate"}</span>
          </div>
        );
      },
    },
    {
      accessorKey: "start_date",
      header: "Duration",
      cell: ({ row }) => {
        const start = new Date(row.original.start_date);
        const end = new Date(row.original.end_date);
        const days = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
        return (
          <div className="min-w-0">
            <p className="text-xs text-ink-muted">
              {start.toLocaleDateString()} → {end.toLocaleDateString()}
            </p>
            <p className="text-xs font-medium text-ink-secondary">{days} days</p>
          </div>
        );
      },
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => <StatusBadge {...statusOf(BOOKING_STATUS, row.original.status)} />,
    },
    {
      accessorKey: "total_amount",
      header: "Amount",
      cell: ({ row }) => (
        <span className="text-sm font-semibold text-ink-primary tabular-nums">
          {new Intl.NumberFormat("en-US", {
            style: "currency",
            currency: row.original.currency_code,
            maximumFractionDigits: 0,
          }).format(row.original.total_amount)}
        </span>
      ),
    },
  ];

  if (loading)
    return (
      <div className="flex justify-center p-8">
        <Spinner size="sm" />
      </div>
    );

  return (
    <SectionCard title="Rental History" subtitle="Every booking this client has made" icon={Calendar} padding={false}>
      {bookings.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title="No bookings yet"
          description="This client's bookings will appear here."
          compact
        />
      ) : (
        <>
          <div className="hidden md:block">
            <DataTable data={paginated} columns={columns} />
          </div>
          <div className="md:hidden divide-y divide-surface-border">
            {bookings.map((booking) => {
              const vehicle = vehicleMap.get(booking.vehicle_id);
              return (
                <button
                  key={booking.id}
                  type="button"
                  onClick={() => router.push(`/dashboard/bookings/${booking.id}`)}
                  className="w-full p-4 text-left flex items-center justify-between gap-3 hover:bg-surface-hover transition-colors"
                >
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-ink-primary truncate">
                      {vehicle ? `${vehicle.make} ${vehicle.model}` : `Vehicle #${booking.vehicle_id}`}
                    </span>
                    <span className="block mt-1 text-xs text-ink-muted">
                      {new Date(booking.start_date).toLocaleDateString()} →{" "}
                      {new Date(booking.end_date).toLocaleDateString()}
                    </span>
                    <span className="block mt-1 text-xs font-semibold text-ink-secondary">
                      {booking.currency_code} {Number(booking.total_amount).toLocaleString()}
                    </span>
                  </span>
                  <StatusBadge {...statusOf(BOOKING_STATUS, booking.status)} />
                </button>
              );
            })}
          </div>
          {totalPages > 1 && (
            <div className="hidden md:block p-3 border-t border-surface-border">
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                totalItems={bookings.length}
                pageSize={pageSize}
                onPageChange={setCurrentPage}
              />
            </div>
          )}
        </>
      )}
    </SectionCard>
  );
}
