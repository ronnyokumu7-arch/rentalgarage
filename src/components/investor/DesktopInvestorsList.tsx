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
import DataTable, { type RowAction } from "@/components/ui/DataTable";
import ListToolbar, { ToolbarMetric } from "@/components/ui/ListToolbar";
import InvestorStatusPill from "@/components/investor/InvestorStatusPill";
import type { User as UserType } from "@/lib/types";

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

  // ✅ Map metrics to the shared ListToolbar format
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
            className="h-9 px-4 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white text-sm font-bold flex items-center justify-center gap-2 transition-all shadow-sm flex-shrink-0 active:scale-[0.98]"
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
            {
              header: "Investor",
              accessorKey: "full_name",
              cell: ({ row }) => {
                const investor = row.original;
                return (
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-full border border-[var(--color-surface-border)] flex items-center justify-center text-[var(--color-ink-subtle)] shrink-0 bg-[var(--color-surface-hover)]">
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
                      {investor.email && (
                        <a
                          href={`mailto:${investor.email}`}
                          onClick={(e) => e.stopPropagation()}
                          className="flex items-center gap-1.5 text-xs text-[var(--color-ink-muted)] hover:text-[var(--color-primary)] transition-colors truncate mt-0.5"
                        >
                          <Mail size={12} className="text-[var(--color-ink-subtle)] flex-shrink-0" aria-hidden="true" />
                          <span className="truncate">{investor.email}</span>
                        </a>
                      )}
                    </div>
                  </div>
                );
              },
            },
            {
              header: "Phone",
              accessorKey: "phone_number",
              cell: ({ row }) => (
                <div className="flex items-center gap-2 text-sm text-[var(--color-ink)]">
                  <Phone size={14} className="text-[var(--color-ink-subtle)]" aria-hidden="true" />
                  <span className="font-medium">{row.original.phone_number || "—"}</span>
                </div>
              ),
            },
            {
              header: "Status",
              accessorKey: "is_onboarded",
              cell: ({ row }) => {
                const status = getInvestorStatus(row.original);
                return <InvestorStatusPill status={status} />;
              },
            },
            {
              header: "Joined",
              accessorKey: "created_at",
              cell: ({ row }) => (
                <span className="text-sm text-[var(--color-ink-muted)]">
                  {new Date(row.original.created_at).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                </span>
              ),
            },
          ]}
          rowActions={getInvestorActions}
          getRowId={(investor) => String(investor.id)}
          onRowClick={(investor) => router.push(`/dashboard/investors/${investor.id}`)}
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
