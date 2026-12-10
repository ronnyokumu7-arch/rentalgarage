// src/app/investor/earnings/page.tsx
"use client";

import { useState, useMemo, useEffect } from "react";
import {
  Wallet, TrendUp as TrendingUp, Clock, CheckCircle, MagnifyingGlass as Search, Funnel as Filter,
  ArrowDownRight, Minus, CalendarDots as Calendar
} from "@phosphor-icons/react/ssr";
import DataTable from "@/components/ui/DataTable";
import CardGrid from "@/components/ui/CardGrid";
import FilterDropdown from "@/components/ui/FilterDropdown";
import DesktopStatCard from "@/components/dashboard/DesktopStatCard";
import { MobileHeroEarnings } from "@/components/dashboard/MobileDashboardCards";
import MobileEarningsStatsCarousel from "@/components/investor/MobileEarningsStatsCarousel";
import type { InvestorEarning, EarningStatus, EarningType } from "@/lib/types";
import { investorLedgerApi } from "@/lib/api/investorLedger";
import type { InvestorLedgerSummary } from "@/lib/types";
import toast from "@/lib/notifications";

const STATUS_FILTER_OPTIONS: { value: EarningStatus | ""; label: string }[] = [
  { value: "", label: "All Statuses" },
  { value: "pending", label: "Pending" },
  { value: "cleared", label: "Cleared" },
  { value: "paid", label: "Paid" },
];

const statusStyles: Record<EarningStatus, { bg: string; text: string }> = {
  pending: { bg: "bg-amber-500/10", text: "text-amber-600 dark:text-amber-400" },
  cleared: { bg: "bg-emerald-500/10", text: "text-emerald-600 dark:text-emerald-400" },
  paid: { bg: "bg-blue-500/10", text: "text-blue-600 dark:text-blue-400" },
};

const statusLabels: Record<EarningStatus, string> = {
  pending: "Pending",
  cleared: "Cleared",
  paid: "Paid",
};

const typeIcons: Record<EarningType, React.ElementType> = {
  revenue_share: TrendingUp,
  maintenance_deduction: Minus,
  payout: Wallet,
};

const typeColors: Record<EarningType, string> = {
  revenue_share: "text-emerald-600 dark:text-emerald-400",
  maintenance_deduction: "text-rose-600 dark:text-rose-400",
  payout: "text-blue-600 dark:text-blue-400",
};

const typeBgColors: Record<EarningType, string> = {
  revenue_share: "bg-emerald-500/10",
  maintenance_deduction: "bg-rose-500/10",
  payout: "bg-blue-500/10",
};

export default function InvestorEarningsPage() {
  const [earnings, setEarnings] = useState<InvestorEarning[]>([]);
  const [summary, setSummary] = useState<InvestorLedgerSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<EarningStatus | "">("");

  useEffect(() => {
    let active = true;
    investorLedgerApi
      .get({ page: 1, page_size: 200 })
      .then((response) => {
        if (!active) return;
        setEarnings(response.entries);
        setSummary(response.summary);
      })
      .catch(() => {
        if (active) toast.error("Failed to load investor earnings.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const stats = useMemo(() => {
    return {
      totalEarnings: summary?.total_earnings ?? 0,
      thisMonth: summary?.this_month ?? 0,
      pendingPayout: summary?.pending_payout ?? 0,
      lastPayoutAmount: summary?.last_payout_amount ?? 0,
      lastPayoutDate: summary?.last_payout_date
        ? new Date(summary.last_payout_date).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
          })
        : "—",
      nextEarningsDate: summary?.next_earnings_date
          ? new Date(`${summary.next_earnings_date}T00:00:00`).toLocaleDateString("en-KE", {
              day: "numeric",
              month: "long",
              year: "numeric",
            })
          : "No upcoming monthly earnings date",
    };
  }, [summary]);

  const filteredEarnings = useMemo(() => {
    return earnings.filter((e) => {
      const searchLower = search.toLowerCase();
      const matchesSearch =
        (e.vehicle_plate ?? "").toLowerCase().includes(searchLower) ||
        e.description.toLowerCase().includes(searchLower);
      const matchesStatus = statusFilter === "" || e.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [earnings, search, statusFilter]);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  };

  const formatAmount = (amount: number, isDeduction: boolean) => {
    const prefix = isDeduction ? "-" : "";
    return `${prefix}KES ${Math.abs(amount).toLocaleString()}`;
  };

  return (
    <div className="space-y-6">
      {/* ✅ Standard page header — bare icon hidden on mobile, subhead aligned to icon's left edge */}
      <div>
        <div className="flex items-center gap-3">
          <span className="hidden sm:inline-flex">
            <Wallet size={28} weight="light" className="text-[var(--color-primary)]" aria-hidden="true" />
          </span>
          <h1 className="text-xl sm:text-2xl font-bold text-[var(--color-ink)] tracking-tight">
            Earnings &amp; Payouts
          </h1>
        </div>
        <p className="text-sm sm:text-base leading-relaxed text-[var(--color-ink-muted)] mt-1">
          Track your revenue share, deductions, and payout history.
        </p>
      </div>

      {/* ✅ MOBILE: Hero + 3-card carousel */}
      {loading && (
        <div className="py-8 text-center text-sm text-[var(--color-ink-muted)]">
          Loading earnings...
        </div>
      )}

      <div className="lg:hidden space-y-3">
        <MobileHeroEarnings
          value={`KES ${stats.totalEarnings.toLocaleString()}`}
        />
        <MobileEarningsStatsCarousel
          thisMonth={`KES ${stats.thisMonth.toLocaleString()}`}
          pendingPayout={stats.pendingPayout}
          lastPayoutAmount={stats.lastPayoutAmount}
          lastPayoutDate={stats.lastPayoutDate}
        />
      </div>

      {/* ✅ DESKTOP: 4 stat cards */}
      <div className="hidden lg:block">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <DesktopStatCard
            label="Total Earnings"
            value={`KES ${stats.totalEarnings.toLocaleString()}`}
            subtext="Lifetime revenue share"
            icon={TrendingUp}
            gradient="from-emerald-500 to-teal-600"
            delay={0.1}
          />
          <DesktopStatCard
            label="This Month"
            value={`KES ${stats.thisMonth.toLocaleString()}`}
            subtext="Current cycle"
            icon={Clock}
            gradient="from-amber-500 to-orange-600"
            delay={0.2}
          />
          <DesktopStatCard
            label="Pending Payout"
            value={`KES ${stats.pendingPayout.toLocaleString()}`}
            subtext="Awaiting next cycle"
            icon={Wallet}
            gradient="from-blue-500 to-indigo-600"
            delay={0.3}
          />
          <DesktopStatCard
            label="Last Payout"
            value={`KES ${stats.lastPayoutAmount.toLocaleString()}`}
            subtext={stats.lastPayoutDate}
            icon={CheckCircle}
            gradient="from-purple-500 to-violet-600"
            delay={0.4}
          />
        </div>
      </div>

      <div className="flex items-start gap-3 rounded-xl border border-[var(--color-surface-border)] bg-[var(--color-surface)] p-4 shadow-[var(--shadow-card)]">
        <Calendar size={20} className="mt-0.5 shrink-0 text-[var(--color-primary)]" aria-hidden="true" />
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-ink-muted)]">
            Next Monthly Earnings Date
          </p>
          <p className="mt-1 text-base font-bold text-[var(--color-ink)]">{stats.nextEarningsDate}</p>
          <p className="mt-1 text-xs text-[var(--color-ink-muted)]">
            Based on the date both parties signed; the agency sets actual payout timing.
          </p>
        </div>
      </div>

      <div className="bg-[var(--color-surface)] rounded-2xl border border-[var(--color-surface-border)] shadow-[var(--shadow-card)] overflow-hidden">
        <div className="p-4 border-b border-[var(--color-surface-border)] bg-[var(--color-surface-hover)]/50 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="flex items-center gap-2 flex-1 sm:max-w-md">
            <div className="relative flex-1">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-ink-subtle)] pointer-events-none" aria-hidden="true" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search vehicle or description..."
                className="w-full pl-9 pr-4 py-2 rounded-xl border border-[var(--color-surface-border)] bg-[var(--color-surface)] text-[var(--color-ink)] placeholder-[var(--color-ink-subtle)] focus:ring-2 focus:ring-[var(--color-primary)]/20 focus:border-[var(--color-primary)] outline-none transition-all text-sm"
              />
            </div>
            <FilterDropdown
              filterId="earnings-status"
              label="Status"
              options={STATUS_FILTER_OPTIONS.filter((opt) => opt.value !== "").map((opt) => ({
                ...opt,
                count: filteredEarnings.filter((e) => e.status === opt.value).length,
              }))}
              value={statusFilter || null}
              onChange={(value) => setStatusFilter((value || "") as EarningStatus | "")}
              icon={Filter}
            />
          </div>

          <button className="flex items-center justify-center gap-2 px-4 py-2 rounded-xl border border-[var(--color-surface-border)] bg-[var(--color-surface)] text-xs font-bold text-[var(--color-ink)] hover:bg-[var(--color-surface-hover)] transition-all">
            <ArrowDownRight size={14} aria-hidden="true" />
            Export CSV
          </button>
        </div>

        {!loading && filteredEarnings.length === 0 ? (
          <div className="p-12 text-center">
            <div className="w-16 h-16 rounded-2xl bg-[var(--color-surface-hover)] border border-[var(--color-surface-border)] flex items-center justify-center mx-auto mb-4">
              <Wallet size={24} className="text-[var(--color-ink-subtle)]" aria-hidden="true" />
            </div>
            <h3 className="text-base font-bold text-[var(--color-ink)] mb-2">No earnings found</h3>
            <p className="text-sm text-[var(--color-ink-muted)]">
              {search || statusFilter ? "Try adjusting your search query or filters." : "Your earnings ledger will appear here once your vehicles start generating revenue."}
            </p>
          </div>
        ) : (
          <>
            <div className="block md:hidden">
              <CardGrid
                data={filteredEarnings}
                getCardId={(e) => e.id}
                compact={true}
                showGlassEffect={true}
                cardClassName="!p-4 hover:!border-[var(--color-primary)]/40 transition-all duration-300"
                containerClassName="px-2 pb-4"
                maxHeight="calc(100vh - 200px)"
                renderCardHeader={({ item }) => {
                  const Icon = typeIcons[item.transaction_type];
                  const color = typeColors[item.transaction_type];
                  const bg = typeBgColors[item.transaction_type];
                  return (
                    <div className="flex items-center justify-between w-full">
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${bg}`}>
                          <Icon size={18} className={color} aria-hidden="true" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-bold text-[var(--color-ink)] truncate">{item.vehicle_plate || "All vehicles"}</p>
                          <p className="text-[10px] text-[var(--color-ink-muted)] truncate">{item.description}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className={`text-sm font-bold tabular-nums ${item.transaction_type === 'maintenance_deduction' ? 'text-rose-600' : 'text-[var(--color-ink)]'}`}>
                          {formatAmount(item.amount, item.transaction_type === 'maintenance_deduction')}
                        </p>
                        <span className={`inline-block mt-1 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase ${statusStyles[item.status].bg} ${statusStyles[item.status].text}`}>
                          {statusLabels[item.status]}
                        </span>
                      </div>
                    </div>
                  );
                }}
                renderCardBody={({ item }) => (
                  <div className="mt-3 pt-3 border-t border-[var(--color-surface-border)]/60 flex items-center justify-between text-xs text-[var(--color-ink-muted)]">
                    <span>Recorded on</span>
                    <span className="font-medium">{formatDate(item.created_at)}</span>
                  </div>
                )}
              />
            </div>

            <div className="hidden md:block">
              <DataTable
                data={filteredEarnings}
                columns={[
                  {
                    header: "Date",
                    accessorKey: "created_at",
                    cell: ({ row }) => (
                      <span className="text-sm text-[var(--color-ink-muted)] whitespace-nowrap">
                        {formatDate(row.original.created_at)}
                      </span>
                    ),
                  },
                  {
                    header: "Vehicle",
                    accessorKey: "vehicle_plate",
                    cell: ({ row }) => (
                      <span className="text-sm font-semibold text-[var(--color-ink)] font-mono">
                        {row.original.vehicle_plate || "All vehicles"}
                      </span>
                    ),
                  },
                  {
                    header: "Type",
                    accessorKey: "transaction_type",
                    cell: ({ row }) => {
                      const type = row.original.transaction_type;
                      const Icon = typeIcons[type];
                      const color = typeColors[type];
                      const label = type === "revenue_share" ? "Revenue Share" : type === "maintenance_deduction" ? "Maintenance" : "Payout";
                      return (
                        <div className="flex items-center gap-2">
                          <Icon size={16} className={color} aria-hidden="true" />
                          <span className="text-sm font-medium text-[var(--color-ink)]">{label}</span>
                        </div>
                      );
                    },
                  },
                  {
                    header: "Description",
                    accessorKey: "description",
                    cell: ({ row }) => (
                      <span className="text-sm text-[var(--color-ink-muted)] line-clamp-1">
                        {row.original.description}
                      </span>
                    ),
                  },
                  {
                    header: "Status",
                    accessorKey: "status",
                    cell: ({ row }) => {
                      const style = statusStyles[row.original.status];
                      return (
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold uppercase ${style.bg} ${style.text}`}>
                          {statusLabels[row.original.status]}
                        </span>
                      );
                    },
                  },
                  {
                    header: "Amount",
                    accessorKey: "amount",
                    cell: ({ row }) => {
                      const isDeduction = row.original.transaction_type === "maintenance_deduction";
                      return (
                        <span className={`text-sm font-bold tabular-nums text-right ${isDeduction ? "text-rose-600 dark:text-rose-400" : "text-[var(--color-ink)]"}`}>
                          {formatAmount(row.original.amount, isDeduction)}
                        </span>
                      );
                    },
                  },
                ]}
                getRowId={(e) => e.id}
                emptyMessage="No earnings found"
                viewMode="desktop"
              />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
