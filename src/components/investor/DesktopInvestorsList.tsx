// src/components/investor/DesktopInvestorsList.tsx
"use client";

import { useRouter } from "next/navigation";
import {
  UserPlus,
  Phone,
  User as UserIcon,
  Archive,
  Funnel as Filter,
  Envelope as Mail,
  User,
  CircleNotch as Loader2,
} from "@phosphor-icons/react/ssr";
import DataTable, { type RowAction, type ColumnMeta } from "@/components/ui/DataTable";
import ListToolbar, { ToolbarMetric } from "@/components/ui/ListToolbar";
import InvestorStatusPill from "@/components/investor/InvestorStatusPill";
import type { User as UserType } from "@/lib/types";

/* ──────────────────────────────────────────────────────────────────────
   Mock helpers — real field if present, deterministic mock otherwise.
────────────────────────────────────────────────────────────────────── */

function getAssetCounts(investor: UserType): { active: number; pending: number } {
  const activeRaw = (investor as any).active_vehicle_count;
  const pendingRaw = (investor as any).pending_vehicle_count;

  if (typeof activeRaw === "number" || typeof pendingRaw === "number") {
    return {
      active: typeof activeRaw === "number" ? activeRaw : 0,
      pending: typeof pendingRaw === "number" ? pendingRaw : 0,
    };
  }

  const vehicles = (investor as any).vehicles;
  if (Array.isArray(vehicles)) {
    const active = vehicles.filter((v: any) => !v.is_archived && v.status !== "pending_activation").length;
    const pending = vehicles.filter((v: any) => !v.is_archived && v.status === "pending_activation").length;
    return { active, pending };
  }

  const id = investor.id;
  return {
    active: (id % 3) + 1,
    pending: id % 2 === 0 ? 1 : 0,
  };
}

function getLeaseEndDate(investor: UserType): string | null {
  const raw =
    (investor as any).contract_end_date ??
    (investor as any).investor_contract_end_date ??
    (investor as any).lease_end_date;
  if (typeof raw === "string") return raw;
  if (!investor.created_at) return null;
  const d = new Date(investor.created_at);
  if (isNaN(d.getTime())) return null;
  d.setMonth(d.getMonth() + 12 + (investor.id % 6));
  return d.toISOString();
}

type LeaseView = { text: string; cls: string; tooltip: string };

function getLeaseState(endISO: string | null): LeaseView | null {
  if (!endISO) return null;
  const end = new Date(endISO);
  if (isNaN(end.getTime())) return null;

  const days = Math.ceil((end.getTime() - Date.now()) / 86400000);
  const nice = end.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });

  if (days < 0) {
    return { text: `Expired ${nice}`, cls: "text-rose-600 dark:text-rose-400 font-semibold", tooltip: `Expired on ${nice}` };
  }
  if (days <= 30) {
    return { text: nice, cls: "text-rose-600 dark:text-rose-400 font-semibold", tooltip: `Expires in ${days} day${days === 1 ? "" : "s"} — valid till ${nice}` };
  }
  if (days <= 60) {
    return { text: nice, cls: "text-amber-600 dark:text-amber-400 font-semibold", tooltip: `Expires in ${days} days — valid till ${nice}` };
  }
  return { text: nice, cls: "text-[var(--color-ink-muted)]", tooltip: `Valid till ${nice}` };
}

function renderAssetLabel(counts: { active: number; pending: number }): string {
  const { active, pending } = counts;
  if (active === 0 && pending === 0) return "—";
  if (active > 0 && pending === 0) {
    return `${active} active ${active === 1 ? "car" : "cars"}`;
  }
  if (active === 0 && pending > 0) {
    return `${pending} pending ${pending === 1 ? "car" : "cars"}`;
  }
  return `${active} active · ${pending} pending`;
}

/** Avatar colors by investor status — emerald active, amber pending, muted default. */
function getAvatarColor(status: "active" | "pending" | string): string {
  if (status === "active") {
    return "bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400";
  }
  if (status === "pending") {
    return "bg-amber-500/10 border-amber-500/20 text-amber-600 dark:text-amber-400";
  }
  return "bg-[var(--color-surface-hover)] border-[var(--color-surface-border)] text-[var(--color-ink-subtle)]";
}

/* ──────────────────────────────────────────────────────────────────────
   Props
────────────────────────────────────────────────────────────────────── */

interface DesktopInvestorsListProps {
  loading: boolean;
  search: string;
  setSearch: (v: string) => void;
  statusFilter: string | null;
  setStatusFilter: (v: string | null) => void;
  statusOptions: { label: string; value: string; count: number }[];
  paginatedInvestors: UserType[];
  currentPage: number;
  setCurrentPage: (p: number) => void;
  totalPages: number;
  pageSize: number;
  totalItems: number;
  metrics: { total: number; active: number; pending: number };
  onAddInvestor: () => void;
  getInvestorStatus: (investor: UserType) => "active" | "pending";
}

export default function DesktopInvestorsList({
  loading,
  search,
  setSearch,
  statusFilter,
  setStatusFilter,
  statusOptions,
  paginatedInvestors,
  currentPage,
  setCurrentPage,
  totalPages,
  pageSize,
  totalItems,
  metrics,
  onAddInvestor,
  getInvestorStatus,
}: DesktopInvestorsListProps) {
  const router = useRouter();

  const toolbarMetrics: ToolbarMetric[] = [
    { label: "Investors", value: metrics.total },
    { label: "Active", value: metrics.active, className: "text-[var(--color-success-text)]" },
    { label: "Pending", value: metrics.pending, className: "text-amber-600 dark:text-amber-400" },
  ];

  const getInvestorActions = (investor: UserType): RowAction<UserType>[] =>
    [
      {
        label: "View Profile",
        icon: UserIcon,
        onClick: () => router.push(`/dashboard/investors/${investor.id}`),
      },
      {
        label: "Resend Invite",
        icon: Mail,
        variant: "primary",
        disabled: getInvestorStatus(investor) !== "pending",
        onClick: () => {
          // TODO: wire to invite resend endpoint
        },
      },
      {
        label: "Archive Investor",
        icon: Archive,
        variant: "danger",
        separator: true,
        onClick: () => {
          // TODO: wire to archive endpoint
        },
      },
    ].filter((action) => !!action.label) as RowAction<UserType>[];

  return (
    <div className="hidden md:block bg-[var(--color-surface)] rounded-2xl border border-[var(--color-surface-border)] shadow-[var(--shadow-card)] overflow-hidden animate-in fade-in duration-300">

      {/* ✅ Shared ListToolbar replaces the inline toolbar */}
      <ListToolbar
        metrics={toolbarMetrics}
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search investors..."
        filterId="investor-status"
        filterLabel="Status"
        filterValue={statusFilter}
        onFilterChange={setStatusFilter}
        filterOptions={statusOptions}
        filterIcon={Filter}
        action={
          <button
            type="button"
            onClick={onAddInvestor}
            className="h-10 px-4 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white text-sm font-bold flex items-center justify-center gap-2 transition-all shadow-sm flex-shrink-0 active:scale-[0.98]"
          >
            <UserPlus size={16} weight="bold" aria-hidden="true" />
            <span className="hidden sm:inline">New Investor</span>
          </button>
        }
      />

      {loading ? (
        <div className="p-12 text-center text-[var(--color-ink-muted)] flex items-center justify-center gap-2">
          <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
          Loading investors...
        </div>
      ) : paginatedInvestors.length === 0 ? (
        <div className="p-12 text-center">
          <div className="w-16 h-16 rounded-2xl bg-[var(--color-surface-hover)] border border-[var(--color-surface-border)] flex items-center justify-center mx-auto mb-4">
            <UserIcon size={24} className="text-[var(--color-ink-subtle)]" aria-hidden="true" />
          </div>
          <h3 className="text-base font-bold text-[var(--color-ink)] mb-2">No investors found</h3>
          <p className="text-sm text-[var(--color-ink-muted)] mb-4">Try adjusting your search query or filters.</p>
        </div>
      ) : (
        <DataTable
          data={paginatedInvestors}
          columns={[
            /* 1. Investor — fixed 260px — avatar color = status */
            {
              header: "Investor Name",
              accessorKey: "full_name",
              meta: { width: 260 } as ColumnMeta,
              cell: ({ row }) => {
                const investor = row.original;
                const status = getInvestorStatus(investor);
                const avatarCls = getAvatarColor(status);

                const tooltipParts = [investor.full_name, investor.email].filter(Boolean) as string[];
                const tooltip = tooltipParts.length > 0 ? tooltipParts.join("\n") : undefined;

                return (
                  <div className="flex items-center gap-3 min-w-0" title={tooltip}>
                    <div className={`w-9 h-9 rounded-full border flex items-center justify-center shrink-0 ${avatarCls}`}>
                      <User size={16} weight="regular" aria-hidden="true" />
                    </div>
                    <div className="min-w-0 flex flex-col">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          router.push(`/dashboard/investors/${investor.id}`);
                        }}
                        className="text-sm font-semibold text-[var(--color-ink)] truncate hover:text-[var(--color-primary)] transition-colors text-left"
                      >
                        {investor.full_name}
                      </button>
                    </div>
                  </div>
                );
              },
            },
            /* 2. Asset — flex */
            {
              header: "Vehicle Asset",
              id: "asset",
              meta: { flex: true, minWidth: 180 } as ColumnMeta,
              cell: ({ row }) => {
                const counts = getAssetCounts(row.original);
                const label = renderAssetLabel(counts);
                return (
                  <span className="text-[13px] font-medium text-[var(--color-ink)]">
                    {label}
                  </span>
                );
              },
            },
            /* 3. Phone — 150px */
            {
              header: "Phone",
              accessorKey: "phone_number",
              meta: { width: 150 } as ColumnMeta,
              cell: ({ row }) => (
                <div className="flex items-center gap-2 text-[13px] text-[var(--color-ink)]">
                  <Phone size={14} className="text-[var(--color-ink-subtle)]" aria-hidden="true" />
                  <span className="font-medium">{row.original.phone_number || "—"}</span>
                </div>
              ),
            },
            /* 4. Status — 130px */
            {
              header: "Account Status",
              accessorKey: "is_onboarded",
              meta: { width: 130 } as ColumnMeta,
              cell: ({ row }) => {
                const status = getInvestorStatus(row.original);
                return <InvestorStatusPill status={status} />;
              },
            },
            /* 5. Lease — 200px — muted healthy / amber ≤60d / rose ≤30d / Expired + date */
            {
              header: "Lease Expiry",
              id: "lease",
              meta: { width: 200 } as ColumnMeta,
              cell: ({ row }) => {
                const endISO = getLeaseEndDate(row.original);
                const view = getLeaseState(endISO);
                if (!view) return <span className="text-[var(--color-ink-subtle)]">—</span>;
                return (
                  <span
                    className={`text-[13px] ${view.cls} whitespace-nowrap`}
                    title={view.tooltip}
                  >
                    {view.text}
                  </span>
                );
              },
            },
            /* 6. Joined — 130px */
            {
              header: "Date Joined",
              accessorKey: "created_at",
              meta: { width: 130 } as ColumnMeta,
              cell: ({ row }) => {
                const d = new Date(row.original.created_at);
                const s = isNaN(d.getTime())
                  ? "—"
                  : d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
                return <span className="text-[13px] text-[var(--color-ink-muted)] whitespace-nowrap">{s}</span>;
              },
            },
          ]}
          rowActions={getInvestorActions}
          getRowId={(investor) => String(investor.id)}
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
