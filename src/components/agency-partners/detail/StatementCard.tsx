// src/components/agency-partners/detail/StatementCard.tsx
// This cycle: what the partner is owed on payday, and how it adds up.
"use client";

import { Minus, Plus, Receipt } from "@phosphor-icons/react";
import FormAlert from "@/components/auth/FormAlert";
import EmptyState from "@/components/ui/EmptyState";
import SectionCard from "@/components/ui/SectionCard";
import { runningText } from "@/lib/partner/pay";
import type { PartnerDialogs } from "@/hooks/agency-partners/usePartnerDialogs";
import { addDays, formatDay, money } from "@/lib/agency-partners/format";
import type { CycleStatement } from "@/lib/agency-partners/types";

const days = (n: number) => `${n} ${n === 1 ? "day" : "days"}`;

function Line({ label, value, note, sign }: { label: string; value: string; note?: string; sign?: "+" | "−" }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-2">
      <div className="min-w-0">
        <p className="text-sm text-ink-secondary">{label}</p>
        {note && <p className="text-xs text-ink-subtle">{note}</p>}
      </div>
      <p className="shrink-0 text-sm font-semibold tabular-nums text-ink-primary">
        {sign && <span className="mr-1 text-ink-muted">{sign}</span>}
        {money(value)}
      </p>
    </div>
  );
}

interface StatementCardProps {
  statement: CycleStatement | null;
  dialogs: PartnerDialogs;
}

export default function StatementCard({ statement, dialogs }: StatementCardProps) {
  if (!statement) {
    return (
      <SectionCard title="This cycle" icon={Receipt}>
        <EmptyState
          compact
          icon={Receipt}
          title="No payout cycle yet"
          description="Payout cycles start once the agreement is active."
        />
      </SectionCard>
    );
  }

  const expected = Number(statement.expected_payout);
  const lastDay = addDays(statement.cycle_end, -1);

  return (
    <SectionCard
      title="This cycle"
      subtitle={`${formatDay(statement.cycle_start)} – ${formatDay(lastDay)}`}
      icon={Receipt}
      actions={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => dialogs.open({ kind: "deduction" })}
            aria-label="Record a deduction"
            title="Record a deduction"
            className="btn-ghost rounded-lg px-2 sm:px-3 py-1.5 text-xs font-semibold flex items-center gap-1"
          >
            <Minus size={14} weight="bold" aria-hidden="true" />
            <span className="hidden sm:inline">Deduction</span>
          </button>
          <button
            type="button"
            onClick={() => dialogs.open({ kind: "payout" })}
            aria-label="Record a payout"
            title="Record a payout"
            className="btn-primary rounded-lg px-2 sm:px-3 py-1.5 text-xs font-semibold flex items-center gap-1"
          >
            <Plus size={14} weight="bold" aria-hidden="true" />
            <span className="hidden sm:inline">Payout</span>
          </button>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="rounded-xl border border-primary/20 bg-primary-subtle p-4">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
            Expected payout on {formatDay(statement.cycle_end)}
          </p>
          <p className={`mt-1 text-3xl font-bold tabular-nums ${expected < 0 ? "text-danger" : "text-ink-primary"}`}>
            {money(statement.expected_payout)}
          </p>
          {expected < 0 && (
            <p className="mt-1 text-xs text-danger">Overpaid. This is taken off the next cycle.</p>
          )}
        </div>

        <div className="divide-y divide-surface-border">
          {Number(statement.brought_forward) !== 0 && (
            <Line label="Brought forward" note="Unpaid balance from earlier cycles" value={statement.brought_forward} />
          )}
          {(Number(statement.trip_earned) !== 0 || Number(statement.monthly_earned) === 0) && (
            <Line
              label={Number(statement.monthly_earned) !== 0 ? "Earned from trips" : "Earned"}
              note={`${days(statement.trip_days)} finished`}
              value={statement.trip_earned}
              sign="+"
            />
          )}
          {Number(statement.monthly_earned) !== 0 && (
            <Line label="Monthly pay" note="Finished days of this cycle" value={statement.monthly_earned} sign="+" />
          )}
          {Number(statement.personal_use) > 0 && (
            <Line label="Personal use" note="Days the partner used their car" value={statement.personal_use} sign="−" />
          )}
          {(Number(statement.personal_use) <= 0 || Number(statement.deductions) !== Number(statement.personal_use)) && (
            <Line
              label={Number(statement.personal_use) > 0 ? "Other deductions" : "Deductions"}
              value={String(Number(statement.deductions) - Number(statement.personal_use))}
              sign="−"
            />
          )}
          <Line label="Already paid" value={statement.payouts} sign="−" />
        </div>

        {runningText(statement) && <FormAlert tone="info">{runningText(statement)}</FormAlert>}
        {statement.trips_without_rate.length > 0 && (
          <FormAlert tone="error">
            {statement.trips_without_rate.length === 1 ? "A trip has" : `${statement.trips_without_rate.length} trips have`}{" "}
            no daily rate, so it isn&apos;t counted yet. Check the car&apos;s rate.
          </FormAlert>
        )}
      </div>
    </SectionCard>
  );
}
