// src/components/partner/earnings/AllTimePanel.tsx
// Shown when "All time" is chosen: lifetime earnings instead of one cycle.
import { Coins } from "@phosphor-icons/react";
import { formatDay, money } from "@/lib/partner/format";
import type { PortalSummary } from "@/lib/partner/types";

export default function AllTimePanel({ summary }: { summary: PortalSummary }) {
  return (
    <div className="flex min-w-0 flex-col gap-5 rounded-ui border border-surface-border bg-surface p-6 shadow-card sm:flex-row sm:items-center sm:p-8 xl:flex-col xl:items-start">
      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-ui bg-gradient-brand text-on-brand">
        <Coins size={26} weight="duotone" aria-hidden="true" />
      </div>
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-widest text-ink-subtle">Earned in total</p>
        <p className="mt-1 text-3xl font-bold tabular-nums text-ink-primary sm:text-4xl">
          {money(summary.earned_total)}
        </p>
        {summary.agreement && (
          <p className="mt-1 text-sm text-ink-muted">
            Since your partnership started on {formatDay(summary.agreement.starts_on)}
          </p>
        )}
      </div>
    </div>
  );
}
