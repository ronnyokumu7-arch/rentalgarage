// src/components/investor/MobileInvestorsList.tsx
"use client";

import { useRouter } from "next/navigation";
import {
  Phone,
  Envelope as Mail, // ✅ FIXED: Envelope is the correct Phosphor icon name
  CalendarDots as CalendarDays,
  CaretRight as ChevronRight,
} from "@phosphor-icons/react/ssr";
import CardGrid, { type RowAction } from "@/components/ui/CardGrid";
import type { User } from "@/lib/types";

interface MobileInvestorsListProps {
  paginatedInvestors: User[];
  getInvestorStatus: (investor: User) => "active" | "pending";
  rowActions: (investor: User) => RowAction<User>[];
}

const INVESTOR_STATUS_STYLES: Record<
  "active" | "pending",
  { bg: string; text: string; dot: string; label: string }
> = {
  active: {
    bg: "bg-[var(--color-success-bg)]",
    text: "text-[var(--color-success-text)]",
    dot: "bg-[var(--color-success)]",
    label: "Active",
  },
  pending: {
    bg: "bg-status-pending",
    text: "text-status-pending",
    dot: "bg-[var(--color-warning)]",
    label: "Pending",
  },
};

const getInvestorInitials = (name?: string | null) => {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

const getInvestorAvatarClasses = (status: "active" | "pending") =>
  status === "active"
    ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
    : "bg-amber-500/15 text-amber-700 dark:text-amber-400";

export default function MobileInvestorsList({
  paginatedInvestors,
  getInvestorStatus,
  rowActions,
}: MobileInvestorsListProps) {
  const router = useRouter();

  return (
    <div className="block md:hidden">
      <CardGrid
        data={paginatedInvestors}
        getCardId={(investor) => String(investor.id)}
        compact={true}
        showGlassEffect={true}
        cardClassName="!p-3 hover:!border-[var(--color-primary)]/40 hover:shadow-[0_12px_40px_rgba(0,0,0,0.1)] transition-all duration-300"
        containerClassName="px-2 pb-4"
        maxHeight="calc(100vh - 160px)"
        rowActions={rowActions}
        renderCardHeader={({ item }) => {
          const status = getInvestorStatus(item);
          const style = INVESTOR_STATUS_STYLES[status];
          return (
            <div
              className="flex items-center justify-between w-full cursor-pointer"
              onClick={() => router.push(`/dashboard/investors/${item.id}`)}
            >
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div className="relative flex-shrink-0">
                  <div className={`w-10 h-10 rounded-xl border border-[var(--color-surface-border)] flex items-center justify-center overflow-hidden shadow-md font-bold text-sm ${getInvestorAvatarClasses(status)}`}>
                    <span>{getInvestorInitials(item.full_name)}</span>
                  </div>
                  <div className="absolute -top-0.5 -right-0.5">
                    <div className={`w-3 h-3 rounded-full ${style.dot} ring-2 ring-[var(--color-surface)] shadow-sm`} />
                  </div>
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-bold text-[var(--color-ink)] truncate tracking-tight">
                      {item.full_name}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 mt-0.5">
                    <Mail size={10} className="text-[var(--color-ink-subtle)] flex-shrink-0" aria-hidden="true" />
                    <span className="text-[10px] text-[var(--color-ink-muted)] truncate">
                      {item.email ?? "No email"}
                    </span>
                  </div>
                </div>
              </div>

              <ChevronRight size={16} className="text-[var(--color-ink-subtle)] flex-shrink-0 ml-1" aria-hidden="true" />
            </div>
          );
        }}
        renderCardBody={({ item }) => {
          const status = getInvestorStatus(item);
          const style = INVESTOR_STATUS_STYLES[status];
          return (
            <div className="mt-3 pt-3 border-t border-[var(--color-surface-border)]/60">
              <div className="flex items-center gap-3 mb-3">
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <div className="w-7 h-7 rounded-lg bg-[var(--color-surface-hover)]/80 flex items-center justify-center flex-shrink-0">
                    <Phone size={12} className="text-[var(--color-ink-subtle)]" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[var(--color-ink)] truncate leading-tight">
                      {item.phone_number || "No phone"}
                    </p>
                    <span className="text-[9px] text-[var(--color-ink-muted)] font-medium">Contact</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 min-w-0 flex-1 justify-end">
                  <div className="min-w-0 text-right">
                    <p className="text-xs font-semibold text-[var(--color-ink)] truncate leading-tight">
                      {new Date(item.created_at).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </p>
                    <span className="text-[9px] text-[var(--color-ink-muted)] font-medium">Joined</span>
                  </div>
                  <div className="w-7 h-7 rounded-lg bg-[var(--color-surface-hover)]/80 flex items-center justify-center flex-shrink-0">
                    <CalendarDays size={12} className="text-[var(--color-ink-subtle)]" aria-hidden="true" />
                  </div>
                </div>
              </div>

              <div className={`rounded-xl px-3 py-2.5 border ${status === "pending" ? "bg-amber-500/10 border-amber-500/20" : "bg-[var(--color-surface-hover)]/50 border-[var(--color-surface-border)]/50"}`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-[9px] font-bold uppercase tracking-wider text-[var(--color-ink-subtle)]">Investor</span>
                    <span className="text-[10px] font-semibold text-[var(--color-ink)] truncate font-mono">
                      #{item.id}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <span className={`w-2 h-2 rounded-full ${style.dot} flex-shrink-0`} />
                    <span className={`text-[9px] font-bold uppercase tracking-wide ${style.text}`}>
                      {style.label}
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
