// src/components/drivers/DesktopDriversList.tsx
"use client";

import {
  Users,
  UserPlus,
  MagnifyingGlass as Search,
  Phone,
  User,
  ShieldCheck,
  CircleNotch as Loader2,
} from "@phosphor-icons/react/ssr";
import DataTable, { RowAction } from "@/components/ui/DataTable";
import ListToolbar, { ToolbarMetric } from "@/components/ui/ListToolbar";
import DriverStatusPill from "@/components/drivers/DriverStatusPill";
import type { DriverListItem, DriverStatus } from "@/lib/types";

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
  if (!expiry) return { label: "N/A", cls: "text-[var(--color-ink-muted)]" };
  const days = Math.ceil((new Date(expiry).getTime() - Date.now()) / 86400000);
  if (days < 0) return { label: "EXPIRED", cls: "text-[var(--color-danger)] font-bold" };
  if (days <= 30) return { label: `${days}d LEFT`, cls: "text-[var(--color-warning-text)] font-bold" };
  return { label: "VALID", cls: "text-[var(--color-success-text)] font-bold" };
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
    <div className="hidden md:block bg-[var(--color-surface)] rounded-2xl border border-[var(--color-surface-border)] shadow-[var(--shadow-card)] overflow-hidden animate-in fade-in duration-300">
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
            className="h-9 px-4 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white text-sm font-bold flex items-center justify-center gap-2 transition-all shadow-sm flex-shrink-0 active:scale-[0.98]"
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
        <DataTable
          data={paginatedDrivers}
          columns={[
            {
              header: "Driver",
              accessorKey: "full_name",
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
                        <span className="text-sm font-semibold text-[var(--color-ink)] truncate">
                          {driver.full_name}
                        </span>
                        {avatarStyle.showBadge && (
                          <ShieldCheck size={14} className="text-emerald-500 flex-shrink-0" aria-hidden="true" />
                        )}
                      </div>
                      <span className="text-xs text-[var(--color-ink-muted)] truncate mt-0.5">
                        {PAY_LABELS[driver.pay_mode]}
                      </span>
                    </div>
                  </div>
                );
              },
            },
            {
              header: "Contact",
              accessorKey: "phone",
              cell: ({ row }) => (
                <div className="flex items-center gap-2 text-sm text-[var(--color-ink)]">
                  <Phone size={12} className="text-[var(--color-ink-subtle)] flex-shrink-0" aria-hidden="true" />
                  <span className="font-medium">{row.original.phone}</span>
                </div>
              ),
            },
            {
              header: "National ID",
              accessorKey: "id_number_masked",
              cell: ({ row }) => (
                <span className="text-sm font-semibold text-[var(--color-ink)] tracking-wide font-mono">
                  {row.original.id_number_masked || "N/A"}
                </span>
              ),
            },
            {
              header: "Driving License",
              accessorKey: "dl_number_masked",
              cell: ({ row }) => {
                const dl = dlState(row.original.dl_expiry);
                return (
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-[var(--color-ink)] tracking-wide font-mono">
                      {row.original.dl_number_masked || "N/A"}
                    </span>
                    <span className={`text-[10px] ${dl.cls}`}>{dl.label}</span>
                  </div>
                );
              },
            },
            {
              header: "Status",
              accessorKey: "status",
              cell: ({ row }) => <DriverStatusPill status={row.original.status} />,
            },
          ]}
          rowActions={getDriverActions}
          getRowId={(d) => d.id}
          onRowClick={(d) => onEditDriver(d.id)}
          loading={loading}
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={totalItems}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
          viewMode="desktop"
        />
      )}
    </div>
  );
}
