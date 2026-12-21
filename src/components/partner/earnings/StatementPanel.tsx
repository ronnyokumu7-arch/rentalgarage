// src/components/partner/earnings/StatementPanel.tsx
// One payout cycle, added up line by line, so the partner can check the sum.
import { CheckCircle, Clock } from "@phosphor-icons/react";
import Badge from "@/components/ui/Badge";
import type { CycleStatement } from "@/lib/agency-partners/types";
import { addDays, formatDay, money, plural } from "@/lib/partner/format";

function Line({ label, note, value, sign, strong }: { label: string; note?: string; value: string; sign?: "+" | "−"; strong?: boolean }) {
  return (
    <div className={`flex items-baseline justify-between gap-4 py-3 ${strong ? "border-t-2 border-surface-border-strong" : ""}`}>
      <div className="min-w-0">
        <dt className={`text-sm ${strong ? "font-bold text-ink-primary" : "text-ink-secondary"}`}>{label}</dt>
        {note && <p className="text-xs text-ink-subtle">{note}</p>}
      </div>
      <dd className={`shrink-0 tabular-nums ${strong ? "text-base font-bold text-ink-primary" : "text-sm font-semibold text-ink-primary"}`}>
        {sign && <span className="mr-1 text-ink-muted">{sign}</span>}
        {money(value)}
      </dd>
    </div>
  );
}

export default function StatementPanel({ statement, current }: { statement: CycleStatement; current: boolean }) {
  const balance = Number(statement.expected_payout);
  const settled = !current && balance === 0;
  const headline = current ? "Expected payout" : balance > 0 ? "Still to be paid" : balance < 0 ? "Carried to next cycle" : "Paid in full";

  return (
    <div className="grid min-w-0 grid-cols-1 gap-8 rounded-3xl border border-surface-border bg-surface p-6 shadow-card sm:p-8 md:grid-cols-5">
      <div className="space-y-3 md:col-span-2">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-xs font-semibold uppercase tracking-widest text-ink-subtle">{headline}</p>
          {settled && (
            <Badge variant="success" size="xs">
              <CheckCircle size={12} weight="fill" aria-hidden="true" /> Settled
            </Badge>
          )}
        </div>
        <p className={`text-4xl font-bold tabular-nums tracking-tight ${balance < 0 ? "text-danger" : "text-ink-primary"}`}>
          {money(Math.abs(balance))}
        </p>
        <p className="text-sm text-ink-muted">
          {current ? "Payday" : "Payday was"} <span className="font-semibold text-ink-primary">{formatDay(statement.cycle_end)}</span>
          {" · "}for {formatDay(statement.cycle_start)} – {formatDay(addDays(statement.cycle_end, -1))}
        </p>
        {current && statement.earning_now_days > 0 && (
          <p className="inline-flex items-start gap-2 rounded-xl bg-primary-subtle px-3 py-2 text-xs text-ink-secondary">
            <Clock size={14} weight="bold" aria-hidden="true" className="mt-0.5 shrink-0 text-primary" />
            {plural(statement.earning_now_days, "day")} running now, worth {money(statement.earning_now)}. Each day is added once it finishes.
          </p>
        )}
      </div>

      <dl className="md:col-span-3">
        {Number(statement.brought_forward) !== 0 && (
          <Line label="From earlier cycles" note="Left over from before this cycle" value={statement.brought_forward} />
        )}
        <Line label="Earned" note={plural(statement.earned_days, "finished day")} value={statement.earned} sign="+" />
        <Line label="Deductions" value={statement.deductions} sign="−" />
        <Line label="Already paid to you" value={statement.payouts} sign="−" />
        <Line label={current ? "Expected payout" : "Balance"} value={statement.expected_payout} strong />
      </dl>
    </div>
  );
}
