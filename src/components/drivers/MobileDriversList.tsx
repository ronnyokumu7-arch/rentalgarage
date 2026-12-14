// src/components/drivers/MobileDriversList.tsx
"use client";

import {
  Phone,
  User,
  UserPlus,
  ShieldCheck,
  Users,
  CaretRight as ChevronRight,
  CircleNotch as Loader2,
  Funnel as Filter,
  Briefcase,
  MagnifyingGlass as Search,
} from "@phosphor-icons/react/ssr";
import CardGrid, { RowAction } from "@/components/ui/CardGrid";
import MobilePageToolbar from "@/components/ui/MobilePageToolbar";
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

const STATUS_STYLES: Record<DriverStatus, { bg: string; text: string }> = {
  available: { bg: "bg-[var(--color-success-bg)]", text: "text-[var(--color-success-text)]" },
  on_trip:   { bg: "bg-[var(--color-primary-muted)]", text: "text-[var(--color-primary-text)]" },
  on_leave:  { bg: "bg-[var(--color-warning-bg)]", text: "text-[var(--color-warning-text)]" },
  suspended: { bg: "bg-[var(--color-danger-bg)]", text: "text-[var(--color-danger-text)]" },
};

const STATUS_LABELS: Record<DriverStatus, string> = {
  available: "Available",
  on_trip: "On Trip",
  on_leave: "On Leave",
  suspended: "Suspended",
};

interface MobileDriversListProps {
  loading: boolean;
  paginatedDrivers: DriverListItem[];
  search: string;
  setSearch: (v: string) => void;
  statusFilter: string | null;
  setStatusFilter: (v: string | null) => void;
  statusOptions: { label: string; value: string; count?: number }[];
  activeTab: string;
  handleTabChange: (tab: string) => void;
  onAddDriver: () => void;
  onEditDriver: (id: number) => void;
  getDriverActions: (driver: DriverListItem & { verification_status?: string }) => RowAction<DriverListItem>[];
}

export default function MobileDriversList({
  loading,
  paginatedDrivers,
  search,
  setSearch,
  statusFilter,
  setStatusFilter,
  statusOptions,
  activeTab,
  handleTabChange,
  onAddDriver,
  onEditDriver,
  getDriverActions,
}: MobileDriversListProps) {
  const isFiltering = search.trim() !== "" || statusFilter !== null;

  if (loading) {
    return (
      <div className="md:hidden p-12 text-center text-[var(--color-ink-muted)] flex items-center justify-center gap-2">
        <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" /> Loading drivers...
      </div>
    );
  }

  if (paginatedDrivers.length === 0) {
    return (
      <div className="md:hidden p-12 text-center">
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
    );
  }

  return (
    <div className="md:hidden bg-[var(--color-surface)] rounded-2xl border border-[var(--color-surface-border)] shadow-[var(--shadow-card)] overflow-hidden animate-in fade-in duration-300">
      <div className="p-3 border-b border-[var(--color-surface-border)]">
        <MobilePageToolbar
          search={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search drivers..."
          segment={activeTab}
          onSegmentChange={handleTabChange}
          segments={[{ id: "company", label: "Company", icon: Users }]}
          segmentMenuMode="toggle"
          segmentTriggerIcon={Briefcase}
          filters={[
            {
              id: "driver-status",
              label: "Status",
              options: statusOptions,
              value: statusFilter || null,
              onChange: (v) => setStatusFilter((v || "") as DriverStatus | ""),
              icon: Filter,
            },
          ]}
          primaryAction={
            <button
              onClick={onAddDriver}
              className="w-full h-10 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white text-sm font-bold flex items-center justify-center gap-1.5 transition-all shadow-sm active:scale-[0.99]"
            >
              <UserPlus size={16} weight="bold" aria-hidden="true" />
              Add Driver
            </button>
          }
        />
      </div>

      <CardGrid
        data={paginatedDrivers}
        getCardId={(d) => d.id}
        compact={true}
        showGlassEffect={true}
        cardClassName="!p-3 hover:!border-[var(--color-primary)]/40 hover:shadow-[0_12px_40px_rgba(0,0,0,0.1)] transition-all duration-300"
        containerClassName="px-2 pb-4"
        maxHeight="calc(100vh - 160px)"
        rowActions={getDriverActions}
        renderCardHeader={({ item }) => {
          const vStatus = item.verification_status || "unverified";
          const avatarStyle = getVerificationAvatarStyle(vStatus);
          
          return (
            <div className="flex items-center justify-between w-full cursor-pointer" onClick={() => onEditDriver(item.id)}>
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div className="relative flex-shrink-0">
                  <div 
                    className={`w-10 h-10 rounded-full flex items-center justify-center border ${avatarStyle.bg} ${avatarStyle.border} ${avatarStyle.text}`}
                    title={avatarStyle.tooltip}
                  >
                    <User size={16} weight="regular" aria-hidden="true" />
                  </div>
                  
                  <div className="absolute -top-0.5 -right-0.5">
                    <div className={`w-3 h-3 rounded-full ${item.status === "available" ? "bg-[var(--color-success)]" : item.status === "on_trip" ? "bg-[var(--color-primary)]" : item.status === "on_leave" ? "bg-[var(--color-warning)]" : "bg-[var(--color-danger)]"} ring-2 ring-[var(--color-surface)] shadow-sm`} />
                  </div>
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-sm font-bold text-[var(--color-ink)] truncate tracking-tight uppercase">
                      {item.full_name}
                    </span>
                    {avatarStyle.showBadge && (
                      <ShieldCheck size={14} className="text-[var(--color-success)] flex-shrink-0" aria-hidden="true" />
                    )}
                  </div>
                  <div className="flex items-center gap-1 mt-0.5">
                    <span className="text-[10px] text-[var(--color-ink-muted)] font-medium">
                      {PAY_LABELS[item.pay_mode]}
                    </span>
                  </div>
                </div>
              </div>
              <ChevronRight size={16} className="text-[var(--color-ink-subtle)] flex-shrink-0 ml-1" aria-hidden="true" />
            </div>
          );
        }}
        renderCardBody={({ item }) => {
          const dl = dlState(item.dl_expiry);
          const statusStyle = STATUS_STYLES[item.status] || STATUS_STYLES.suspended;

          return (
            <div className="mt-3 pt-3 border-t border-[var(--color-surface-border)]/60">
              <div className="flex items-center gap-3 mb-3">
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <div className="w-7 h-7 rounded-lg bg-[var(--color-surface-hover)]/80 flex items-center justify-center flex-shrink-0">
                    <Phone size={12} className="text-[var(--color-ink-subtle)]" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[var(--color-ink)] truncate leading-tight">
                      {item.phone}
                    </p>
                    <span className="text-[9px] text-[var(--color-ink-muted)] font-medium">Contact</span>
                  </div>
                </div>
                <div className="flex items-center gap-2 min-w-0 flex-1 justify-end">
                  <div className="min-w-0 text-right">
                    <p className="text-xs font-semibold text-[var(--color-ink)] truncate leading-tight font-mono">
                      {item.id_number_masked || "N/A"}
                    </p>
                    <span className="text-[9px] text-[var(--color-ink-muted)] font-medium">National ID</span>
                  </div>
                  <div className="w-7 h-7 rounded-lg bg-[var(--color-surface-hover)]/80 flex items-center justify-center flex-shrink-0">
                    <span className="text-[9px] font-bold text-[var(--color-ink-subtle)]">ID</span>
                  </div>
                </div>
              </div>

              <div className="rounded-xl px-3 py-2.5 border bg-[var(--color-surface-hover)]/50 border-[var(--color-surface-border)]/50">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-[9px] font-bold uppercase tracking-wider text-[var(--color-ink-subtle)]">DL</span>
                    <span className="text-[10px] font-semibold font-mono text-[var(--color-ink)] truncate">
                      {item.dl_number_masked || "N/A"}
                    </span>
                    <span className={`text-[8px] font-bold ${dl.cls}`}>{dl.label}</span>
                  </div>
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <span className={`w-2 h-2 rounded-full ${item.status === "available" ? "bg-[var(--color-success)]" : item.status === "on_trip" ? "bg-[var(--color-primary)]" : item.status === "on_leave" ? "bg-[var(--color-warning)]" : "bg-[var(--color-danger)]"} flex-shrink-0`} />
                    <span className={`text-[9px] font-bold uppercase tracking-wide ${statusStyle.text}`}>
                      {STATUS_LABELS[item.status]}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          );
        }}
      />
    </div>
  );
}
