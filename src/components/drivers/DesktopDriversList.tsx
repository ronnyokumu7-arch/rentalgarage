// src/components/drivers/DesktopDriversList.tsx
"use client";

import {
  Users,
  UserPlus,
  MagnifyingGlass as Search,
  Phone,
  User,
  CircleNotch as Loader2,
} from "@phosphor-icons/react/ssr";
import DataTable, { RowAction, ColumnMeta } from "@/components/ui/DataTable";
import ListToolbar, { ToolbarMetric } from "@/components/ui/ListToolbar";
import StatusBadge from "@/components/ui/StatusBadge";
import { AVATAR_TONE, licenceStatus } from "@/lib/status";
import type { DriverListItem } from "@/lib/types";
import { driverStatusInfo } from "@/lib/drivers/shownStatus";
import TableLink from "@/components/ui/TableLink";
import { COL } from "@/components/ui/tableColumns";
import { displayPhone } from "@/lib/phone";
import PrimaryActionButton from "@/components/ui/PrimaryActionButton";
import PersonName from "@/components/ui/PersonName";

/* — same helpers — */
const PAY_LABELS: Record<string, string> = {
  commission: "Commission",
  fixed_per_job: "Fixed / Job",
  payroll: "Payroll",
};

const formatDate = (dateStr?: string | null) => {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
};

const getRate = (d: DriverListItem): number | null => {
  const daily = d.daily_fee !== null && d.daily_fee !== undefined ? Number(d.daily_fee) : null;
  const commission =
    d.delivery_commission !== null && d.delivery_commission !== undefined ? Number(d.delivery_commission) : null;
  if (d.pay_mode === "commission") return commission ?? daily;
  return daily ?? commission;
};

interface DesktopDriversListProps {
  loading: boolean;
  search: string;
  setSearch: (v: string) => void;
  statusFilter: string | null;
  setStatusFilter: (v: string | null) => void;
  statusOptions: { label: string; value: string; count?: number }[];
  paginatedDrivers: DriverListItem[];
  currentPage: number;
  setCurrentPage: (p: number) => void;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  driverMetrics: { total: number; available: number; onTrip: number; inactive: number; overdueTrip: number };
  onAddDriver: () => void;
  onEditDriver: (id: number) => void;
  getDriverActions: (driver: DriverListItem & { verification_status?: string }) => RowAction<DriverListItem>[];
}

export default function DesktopDriversList({
  loading,
  search,
  setSearch,
  statusFilter,
  setStatusFilter,
  statusOptions,
  paginatedDrivers,
  currentPage,
  setCurrentPage,
  totalPages,
  totalItems,
  pageSize,
  driverMetrics,
  onAddDriver,
  getDriverActions,
}: DesktopDriversListProps) {
  const isFiltering = search.trim() !== "" || statusFilter !== null;

  const metrics: ToolbarMetric[] = [
    { label: "Available", value: driverMetrics.available, tone: "success", filter: "available" },
    { label: "On Trip", value: driverMetrics.onTrip, tone: "brand", filter: "on_trip" },
    // Only while some Available drivers have an expired licence.
    ...(driverMetrics.inactive > 0 || statusFilter === "inactive"
      ? [{ label: "Inactive", value: driverMetrics.inactive, tone: "danger" as const, filter: "inactive" }]
      : []),
    // Only while a driver's trip is past its return time.
    ...(driverMetrics.overdueTrip > 0 || statusFilter === "overdue_trip"
      ? [{ label: "Overdue Trip", value: driverMetrics.overdueTrip, tone: "warning" as const, filter: "overdue_trip" }]
      : []),
  ];

  return (
    <div className="hidden md:block bg-[var(--color-surface)] rounded-ui border border-[var(--color-surface-border)] shadow-[var(--shadow-card)] animate-in fade-in animate-duration-300">
      <ListToolbar
        metrics={metrics}
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search drivers..."
        filterId="driver-status"
        filterLabel="Status"
        filterValue={statusFilter}
        onFilterChange={setStatusFilter}
        filterOptions={statusOptions}
        action={
          <PrimaryActionButton icon={UserPlus} onClick={onAddDriver}>
            Add Driver
          </PrimaryActionButton>
        }
      />

      {loading ? (
        <div className="p-12 text-center text-[var(--color-ink-muted)] flex items-center justify-center gap-2">
          <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" /> Loading drivers...
        </div>
      ) : paginatedDrivers.length === 0 ? (
        <div className="p-12 text-center">
          <div className="w-16 h-16 rounded-ui bg-[var(--color-surface-hover)] border border-[var(--color-surface-border)] flex items-center justify-center mx-auto mb-4">
            {isFiltering ? (
              <Search size={24} className="text-[var(--color-ink-subtle)]" aria-hidden="true" />
            ) : (
              <Users size={24} className="text-[var(--color-ink-subtle)]" aria-hidden="true" />
            )}
          </div>
          <h3 className="text-base font-bold text-[var(--color-ink)] mb-2">
            {isFiltering ? "No drivers found" : "No drivers yet"}
          </h3>
          <p className="text-sm text-[var(--color-ink-muted)] mb-4">
            {isFiltering
              ? "Try adjusting your search query or filters."
              : "Add your first in-house driver to start assigning deliveries."}
          </p>
          {!isFiltering && (
            <button
              onClick={onAddDriver}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-ui bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white text-sm font-bold transition-all shadow-sm active:scale-[0.98]"
            >
              <UserPlus size={16} weight="bold" aria-hidden="true" />
              Add Driver
            </button>
          )}
        </div>
      ) : (
        <div className="rounded-b-ui overflow-hidden">
          <DataTable
            data={paginatedDrivers}
            columns={[
              /* 1. Driver — stretches: avatar + name */
              {
                header: "Driver",
                accessorKey: "full_name",
                meta: COL.identityFlex,
                cell: ({ row }) => {
                  const driver = row.original;
                  // The avatar takes the driver's status colour, the same as their Status pill.
                  const status = driverStatusInfo(driver);
                  return (
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 border ${AVATAR_TONE[status.tone]}`}
                        title={status.label}
                      >
                        <User size={16} weight="regular" aria-hidden="true" />
                      </div>
                      <div className="min-w-0 flex flex-col">
                        <TableLink href={`/dashboard/drivers/${driver.id}`}>
                          <PersonName name={driver.full_name} />
                        </TableLink>
                      </div>
                    </div>
                  );
                },
              },
              /* 2. Phone */
              {
                header: "Phone",
                accessorKey: "phone",
                meta: COL.phone,
                cell: ({ row }) =>
                  row.original.phone ? (
                    <TableLink
                      variant="contact"
                      href={`tel:${String(row.original.phone).replace(/\s/g, "")}`}
                      leading={<Phone size={12} className="flex-shrink-0 text-ink-subtle" aria-hidden="true" />}
                    >
                      {displayPhone(row.original.phone)}
                    </TableLink>
                  ) : (
                    <span className="text-sm text-ink-subtle">—</span>
                  ),
              },
              /* 3. National ID — masked, dash when absent */
              {
                header: "National ID",
                accessorKey: "id_number_masked",
                meta: { width: 140 } as ColumnMeta,
                cell: ({ row }) =>
                  row.original.id_number_masked ? (
                    <span className="text-sm font-semibold text-[var(--color-ink)] tracking-wide font-mono">
                      {row.original.id_number_masked}
                    </span>
                  ) : (
                    <span className="text-sm text-[var(--color-ink-subtle)]">—</span>
                  ),
              },
              /* 4. Driving licence — status only */
              {
                header: "Driving License",
                accessorKey: "dl_expiry",
                meta: { width: 140 } as ColumnMeta,
                // Same label as the Clients table.
                cell: ({ row }) => <StatusBadge look="label" {...licenceStatus(row.original.dl_expiry, true)} />,
              },
              /* 5. Pay — rate, how it is paid underneath; right */
              {
                header: "Pay",
                id: "rate",
                meta: COL.money,
                cell: ({ row }) => {
                  const rate = getRate(row.original);
                  const mode = PAY_LABELS[row.original.pay_mode];
                  return (
                    <div className="flex flex-col items-end">
                      {rate === null || isNaN(rate) ? (
                        // No rate (e.g. payroll): the pay type alone says it.
                        <span className="text-sm text-ink-secondary">{mode ?? "—"}</span>
                      ) : (
                        <>
                          <span className="text-sm font-semibold text-[var(--color-ink)] tabular-nums whitespace-nowrap">
                            KES {rate.toLocaleString()}
                          </span>
                          {mode && <span className="truncate text-xs text-ink-muted">{mode}</span>}
                        </>
                      )}
                    </div>
                  );
                },
              },
              /* 6. Status — StatusBadge (icon + text) */
              {
                header: "Status",
                accessorKey: "status",
                meta: COL.status,
                cell: ({ row }) => <StatusBadge look="label" {...driverStatusInfo(row.original)} />,
              },
              /* 7. Joined */
              {
                header: "Joined",
                accessorKey: "created_at",
                meta: COL.date,
                cell: ({ row }) => (
                  <span className="text-sm text-[var(--color-ink-muted)] whitespace-nowrap">
                    {formatDate(row.original.created_at)}
                  </span>
                ),
              },
            ]}
            rowActions={getDriverActions}
            getRowId={(d) => d.id}
            loading={loading}
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={totalItems}
            pageSize={pageSize}
            onPageChange={setCurrentPage}
            viewMode="desktop"
          />
        </div>
      )}
    </div>
  );
}
