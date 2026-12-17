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
import DriverStatusPill from "@/components/drivers/DriverStatusPill";
import VerifiedBadge from "@/components/ui/VerifiedBadge";
import type { DriverListItem, DriverStatus } from "@/lib/types";

/* — same helpers — */
const PAY_LABELS: Record<string, string> = {
  commission: "Commission",
  fixed_per_job: "Fixed / Job",
  payroll: "Payroll",
};

const getVerificationAvatarStyle = (vStatus: string) => {
  switch (vStatus) {
    case "verified":
      return {
        bg: "bg-[var(--color-surface-hover)]",
        border: "border-[var(--color-surface-border)]",
        text: "text-[var(--color-ink-subtle)]",
        tooltip: "Verified Driver",
        showBadge: true,
      };
    case "under_review":
      return {
        bg: "bg-violet-500/10",
        border: "border-violet-500/20",
        text: "text-violet-600 dark:text-violet-400",
        tooltip: "Verification Under Review",
        showBadge: false,
      };
    case "sent":
      return {
        bg: "bg-blue-500/10",
        border: "border-blue-500/20",
        text: "text-blue-600 dark:text-blue-400",
        tooltip: "Verification Link Sent",
        showBadge: false,
      };
    case "rejected":
      return {
        bg: "bg-amber-500/10",
        border: "border-amber-500/20",
        text: "text-amber-600 dark:text-amber-400",
        tooltip: "Verification Rejected - Action Required",
        showBadge: false,
      };
    default:
      return {
        bg: "bg-amber-500/10",
        border: "border-amber-500/20",
        text: "text-amber-600 dark:text-amber-400",
        tooltip: "Unverified - Action Required",
        showBadge: false,
      };
  }
};

const dlState = (expiry?: string | null) => {
  if (!expiry) {
    return { label: "Not provided", cls: "text-[var(--color-ink-subtle)] italic" };
  }
  const days = Math.ceil((new Date(expiry).getTime() - Date.now()) / 86400000);
  if (days < 0) return { label: "Expired", cls: "text-rose-600 dark:text-rose-400" };
  if (days <= 30) return { label: `Expires in ${days}d`, cls: "text-amber-600 dark:text-amber-400" };
  return { label: "Valid", cls: "text-emerald-600 dark:text-emerald-400" };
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
    d.delivery_commission !== null && d.delivery_commission !== undefined
      ? Number(d.delivery_commission)
      : null;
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
  driverMetrics: { total: number; available: number; onTrip: number };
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
  onEditDriver,
  getDriverActions,
}: DesktopDriversListProps) {
  const isFiltering = search.trim() !== "" || statusFilter !== null;

  const metrics: ToolbarMetric[] = [
    { label: "Drivers", value: driverMetrics.total },
    { label: "Available", value: driverMetrics.available, className: "text-[var(--color-success-text)]" },
    { label: "On Trip", value: driverMetrics.onTrip, className: "text-[var(--color-primary-text)]" },
  ];

  return (
    <div className="hidden md:block bg-[var(--color-surface)] rounded-2xl border border-[var(--color-surface-border)] shadow-[var(--shadow-card)] animate-in fade-in duration-300">
      <ListToolbar
        metrics={metrics}
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search drivers..."
        filterId="driver-status"
        filterLabel="Status"
        filterValue={statusFilter}
        onFilterChange={(v) => setStatusFilter(v as DriverStatus | "")}
        filterOptions={statusOptions}
        action={
          <button
            onClick={onAddDriver}
            className="h-10 px-4 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white text-sm font-bold flex items-center justify-center gap-2 transition-all shadow-sm flex-shrink-0 active:scale-[0.98]"
          >
            <UserPlus size={16} weight="bold" aria-hidden="true" />
            <span className="hidden sm:inline">Add Driver</span>
          </button>
        }
      />

      {loading ? (
        <div className="p-12 text-center text-[var(--color-ink-muted)] flex items-center justify-center gap-2">
          <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" /> Loading drivers...
        </div>
      ) : paginatedDrivers.length === 0 ? (
        <div className="p-12 text-center">
          <div className="w-16 h-16 rounded-2xl bg-[var(--color-surface-hover)] border border-[var(--color-surface-border)] flex items-center justify-center mx-auto mb-4">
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
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white text-sm font-bold transition-all shadow-sm active:scale-[0.98]"
            >
              <UserPlus size={16} weight="bold" aria-hidden="true" />
              Add Driver
            </button>
          )}
        </div>
      ) : (
        <div className="rounded-b-2xl overflow-hidden">
          <DataTable
            data={paginatedDrivers}
            columns={[
              /* 1. Driver — flex — avatar + name link + VerifiedBadge */
              {
                header: "Driver",
                accessorKey: "full_name",
                meta: { flex: true, minWidth: 220 } as ColumnMeta,
                cell: ({ row }) => {
                  const driver = row.original;
                  const vStatus = driver.verification_status || "unverified";
                  const avatarStyle = getVerificationAvatarStyle(vStatus);
                  return (
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 border ${avatarStyle.bg} ${avatarStyle.border} ${avatarStyle.text}`}
                        title={avatarStyle.tooltip}
                      >
                        <User size={16} weight="regular" aria-hidden="true" />
                      </div>
                      <div className="min-w-0 flex flex-col">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onEditDriver(driver.id);
                            }}
                            className="text-sm font-semibold text-[var(--color-ink)] truncate hover:text-[var(--color-primary)] transition-colors text-left"
                          >
                            {driver.full_name}
                          </button>
                          {avatarStyle.showBadge && <VerifiedBadge />}
                        </div>
                      </div>
                    </div>
                  );
                },
              },
              /* 2. Phone — 150px */
              {
                header: "Phone",
                accessorKey: "phone",
                meta: { width: 150 } as ColumnMeta,
                cell: ({ row }) => (
                  <div className="flex items-center gap-2 text-[13px] text-[var(--color-ink)]">
                    <Phone size={12} className="text-[var(--color-ink-subtle)] flex-shrink-0" aria-hidden="true" />
                    <span className="font-medium">{row.original.phone || "—"}</span>
                  </div>
                ),
              },
              /* 3. Driving License — 130px — status only */
              {
                header: "Driving License",
                accessorKey: "dl_expiry",
                meta: { width: 130 } as ColumnMeta,
                cell: ({ row }) => {
                  const dl = dlState(row.original.dl_expiry);
                  return (
                    <span className={`text-[13px] font-semibold ${dl.cls}`}>
                      {dl.label}
                    </span>
                  );
                },
              },
              /* 4. National ID — 140px — masked, dash when absent */
              {
                header: "National ID",
                accessorKey: "id_number_masked",
                meta: { width: 140 } as ColumnMeta,
                cell: ({ row }) =>
                  row.original.id_number_masked ? (
                    <span className="text-[13px] font-semibold text-[var(--color-ink)] tracking-wide font-mono">
                      {row.original.id_number_masked}
                    </span>
                  ) : (
                    <span className="text-[13px] text-[var(--color-ink-subtle)]">—</span>
                  ),
              },
              /* 5. Rate — 130px — right-aligned */
              {
                header: "Rate",
                id: "rate",
                meta: { width: 130 } as ColumnMeta,
                cell: ({ row }) => {
                  const rate = getRate(row.original);
                  if (rate === null || isNaN(rate)) {
                    return (
                      <div className="flex justify-end">
                        <span className="text-[13px] text-[var(--color-ink-subtle)]">—</span>
                      </div>
                    );
                  }
                  return (
                    <div className="flex justify-end">
                      <span className="text-[13px] font-semibold text-[var(--color-ink)] tabular-nums whitespace-nowrap">
                        KES {rate.toLocaleString()}
                      </span>
                    </div>
                  );
                },
              },
              /* 6. Pay Type — 130px */
              {
                header: "Pay Type",
                accessorKey: "pay_mode",
                meta: { width: 130 } as ColumnMeta,
                cell: ({ row }) => (
                  <span className="text-[13px] text-[var(--color-ink-muted)]">
                    {PAY_LABELS[row.original.pay_mode] || "—"}
                  </span>
                ),
              },
              /* 7. Status — 120px — DriverStatusPill (icon + text) */
              {
                header: "Status",
                accessorKey: "status",
                meta: { width: 120 } as ColumnMeta,
                cell: ({ row }) => <DriverStatusPill status={row.original.status} />,
              },
              /* 8. Date Joined — 130px */
              {
                header: "Date Joined",
                accessorKey: "created_at",
                meta: { width: 130 } as ColumnMeta,
                cell: ({ row }) => (
                  <span className="text-[13px] text-[var(--color-ink-muted)] whitespace-nowrap">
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
