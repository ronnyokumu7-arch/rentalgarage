// src/components/partner/earnings/StatementPanel.tsx
// One payout cycle, added up line by line, so the partner can check the sum.
// Lines follow how the partner is paid: trip days, monthly pay, or both.
import { CheckCircle, Clock } from "@phosphor-icons/react";
import StatusBadge from "@/components/ui/StatusBadge";
import type { CycleStatement } from "@/lib/agency-partners/types";
import { addDays, formatDay, money, plural } from "@/lib/partner/format";
import { runningText, statementMix, type PayMix } from "@/lib/partner/pay";

function Line({
  label,
  note,
  value,
  sign,
  strong,
}: {
  label: string;
  note?: string;
  value: string;
  sign?: "+" | "−";
  strong?: boolean;
}) {
  return (
    <div
      className={`flex items-baseline justify-between gap-4 py-3 ${strong ? "border-t-2 border-surface-border-strong" : ""}`}
    >
      <div className="min-w-0">
        <dt className={`text-sm ${strong ? "font-bold text-ink-primary" : "text-ink-secondary"}`}>{label}</dt>
        {note && <p className="text-xs text-ink-subtle">{note}</p>}
      </div>
      <dd
        className={`shrink-0 tabular-nums ${strong ? "text-base font-bold text-ink-primary" : "text-sm font-semibold text-ink-primary"}`}
      >
        {sign && <span className="mr-1 text-ink-muted">{sign}</span>}
        {money(value)}
      </dd>
    </div>
  );
}

function EarnedLines({ statement, mix }: { statement: CycleStatement; mix: PayMix }) {
  const show = statementMix(statement, mix);
  return (
    <>
      {show.daily && (
        <Line
          label={show.monthly ? "Earned from trips" : "Earned"}
          note={plural(statement.trip_days, "finished day")}
          value={statement.trip_earned}
          sign="+"
        />
      )}
      {show.monthly && (
        <Line
          label="Monthly pay"
          note="For the finished days of this cycle"
          value={statement.monthly_earned}
          sign="+"
        />
      )}
    </>
  );
}

function DeductionLines({ statement }: { statement: CycleStatement }) {
  const personal = Number(statement.personal_use);
  if (personal <= 0) return <Line label="Deductions" value={statement.deductions} sign="−" />;
  const other = Number(statement.deductions) - personal;
  return (
    <>
      <Line label="Personal use" note="Days you used your car" value={statement.personal_use} sign="−" />
      {other !== 0 && <Line label="Other deductions" value={String(other)} sign="−" />}
    </>
  );
}

interface Props {
  statement: CycleStatement;
  current: boolean;
  mix: PayMix;
}

export default function StatementPanel({ statement, current, mix }: Props) {
  const running = current ? runningText(statement) : null;
  const balance = Number(statement.expected_payout);
  const settled = !current && balance === 0;
  const headline = current
    ? "Expected payout"
    : balance > 0
      ? "Still to be paid"
      : balance < 0
        ? "Carried to next cycle"
        : "Paid in full";

  return (
    <div className="min-w-0 space-y-6 rounded-ui border border-surface-border bg-surface p-6 shadow-card sm:p-8">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-xs font-semibold uppercase tracking-widest text-ink-subtle">{headline}</p>
          {settled && <StatusBadge tone="success" size="sm" icon={CheckCircle} label="Settled" />}
        </div>
        <p
          className={`text-4xl font-bold tabular-nums tracking-tight ${balance < 0 ? "text-danger" : "text-ink-primary"}`}
        >
          {money(Math.abs(balance))}
        </p>
        <p className="text-sm text-ink-muted">
          {current ? "Payday" : "Payday was"}{" "}
          <span className="font-semibold text-ink-primary">{formatDay(statement.cycle_end)}</span>
          {" · "}for {formatDay(statement.cycle_start)} – {formatDay(addDays(statement.cycle_end, -1))}
        </p>
        {running && (
          <p className="inline-flex items-start gap-2 rounded-ui bg-primary-subtle px-3 py-2 text-xs text-ink-secondary">
            <Clock size={14} weight="bold" aria-hidden="true" className="mt-0.5 shrink-0 text-primary" />
            {running}
          </p>
        )}
      </div>

      <dl className="border-t border-surface-border pt-2">
        {Number(statement.brought_forward) !== 0 && (
          <Line label="From earlier cycles" note="Left over from before this cycle" value={statement.brought_forward} />
        )}
        <EarnedLines statement={statement} mix={mix} />
        <DeductionLines statement={statement} />
        <Line label="Already paid to you" value={statement.payouts} sign="−" />
        <Line label={current ? "Expected payout" : "Balance"} value={statement.expected_payout} strong />
      </dl>
    </div>
  );
}
