// src/components/partner/overview/PayoutHero.tsx
// The one number a partner cares about most: what they'll be paid on payday.
import { CalendarCheck, Clock } from "@phosphor-icons/react";
import type { CycleStatement } from "@/lib/agency-partners/types";
import { addDays, cycleProgress, formatDay, money, plural } from "@/lib/partner/format";

function MiniFigure({ label, value, sign }: { label: string; value: string; sign?: "+" | "−" }) {
  return (
    <div className="min-w-0">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-on-brand/70">{label}</p>
      <p className="mt-1 truncate text-sm font-bold tabular-nums text-on-brand sm:text-base">
        {sign && <span className="mr-0.5 text-on-brand/70">{sign}</span>}
        {money(value)}
      </p>
    </div>
  );
}

export default function PayoutHero({ statement }: { statement: CycleStatement }) {
  const progress = cycleProgress(statement.cycle_start, statement.cycle_end);
  const owed = Number(statement.expected_payout);

  return (
    <div className="relative min-w-0 overflow-hidden rounded-3xl bg-gradient-brand p-6 text-on-brand shadow-xl sm:p-8">
      {/* Soft light in the corners: brand colour only, purely decorative. */}
      <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-on-brand/10 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 -left-10 h-56 w-56 rounded-full bg-on-brand/5 blur-3xl" />

      <div className="relative space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="inline-flex items-center gap-2 text-sm font-medium text-on-brand/80">
            <CalendarCheck size={18} weight="duotone" aria-hidden="true" />
            Next payout on {formatDay(statement.cycle_end)}
          </p>
          <span className="rounded-full bg-on-brand/15 px-3 py-1 text-xs font-semibold text-on-brand">
            Day {progress.day} of {progress.total}
          </span>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-on-brand/70">
            {owed < 0 ? "You owe this cycle" : "Expected payout"}
          </p>
          <p className="mt-2 text-4xl font-bold tabular-nums tracking-tight text-on-brand sm:text-5xl">
            {money(Math.abs(owed))}
          </p>
        </div>

        <div>
          <progress
            value={progress.percent}
            max={100}
            aria-label="How far through this payout cycle we are"
            className="block h-1.5 w-full appearance-none overflow-hidden rounded-full bg-on-brand/20 [&::-moz-progress-bar]:rounded-full [&::-moz-progress-bar]:bg-on-brand [&::-webkit-progress-bar]:bg-on-brand/20 [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-on-brand"
          />
          <p className="mt-2 text-xs text-on-brand/70">
            Cycle {formatDay(statement.cycle_start)} – {formatDay(addDays(statement.cycle_end, -1))}
          </p>
        </div>

        <div className="grid grid-cols-3 gap-4 border-t border-on-brand/15 pt-5">
          <MiniFigure label={`Earned · ${plural(statement.earned_days, "day")}`} value={statement.earned} sign="+" />
          <MiniFigure label="Deductions" value={statement.deductions} sign="−" />
          <MiniFigure label="Already paid" value={statement.payouts} sign="−" />
        </div>

        {statement.earning_now_days > 0 && (
          <p className="inline-flex items-center gap-2 rounded-xl bg-on-brand/10 px-3 py-2 text-xs text-on-brand">
            <Clock size={14} weight="bold" aria-hidden="true" />
            {plural(statement.earning_now_days, "day")} running now, worth {money(statement.earning_now)}. Added once each day finishes.
          </p>
        )}
      </div>
    </div>
  );
}
