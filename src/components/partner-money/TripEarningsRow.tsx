// src/components/partner-money/TripEarningsRow.tsx
// A trip's daily earnings as one row; expand it to see or reverse single days.
"use client";

import { useState } from "react";
import { CaretDown } from "@phosphor-icons/react";
import { formatDay } from "@/lib/agency-partners/format";
import type { TripGroup } from "@/lib/agency-partners/transactions";
import type { MoneyEntry } from "@/lib/agency-partners/types";
import ReverseEntryButton from "./ReverseEntryButton";
import SignedAmount from "./SignedAmount";

interface Props {
  group: TripGroup;
  plate: string | null;
  onReverse?: (entry: MoneyEntry) => void;
}

function dayRange(group: TripGroup): string {
  const first = formatDay(group.days[group.days.length - 1].period_date);
  const last = formatDay(group.days[0].period_date);
  return first === last ? first : `${first} – ${last}`;
}

export default function TripEarningsRow({ group, plate, onReverse }: Props) {
  const [open, setOpen] = useState(false);
  const count = group.days.length;
  const meta = [
    `${count} ${count === 1 ? "day" : "days"}`,
    group.destination,
    dayRange(group),
    group.reversedDays ? `${group.reversedDays} reversed` : null,
  ].filter(Boolean);
  const panelId = `trip-${group.tripId}-days`;

  return (
    <li className="py-3">
      <div className="flex items-start gap-3">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls={panelId}
          className="flex min-w-0 flex-1 items-start gap-2 text-left"
        >
          <CaretDown
            size={14}
            aria-hidden="true"
            className={`mt-1 shrink-0 text-ink-subtle transition-transform duration-200 ${open ? "" : "-rotate-90"}`}
          />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold text-ink-primary">
              Trip earnings{plate && ` · ${plate}`}
            </span>
            <span className="block truncate text-xs text-ink-subtle">{meta.join(" · ")}</span>
          </span>
        </button>
        <SignedAmount amount={group.total} sign={1} />
        {onReverse && <span className="w-7 shrink-0" aria-hidden="true" />}
      </div>

      {open && (
        <ul id={panelId} className="mt-2 ml-6 divide-y divide-surface-border border-l border-surface-border pl-3">
          {group.days.map((day) => (
            <li key={day.id} className="flex items-center gap-3 py-2">
              <p
                className={`min-w-0 flex-1 text-xs ${day.reversed ? "text-ink-muted line-through" : "text-ink-primary"}`}
              >
                <span className="font-semibold">Day {day.day_index}</span>
                <span className="text-ink-subtle">
                  {" "}
                  · {formatDay(day.period_date)} · #{day.id}
                </span>
              </p>
              <SignedAmount amount={day.amount} sign={1} struck={day.reversed} />
              <ReverseEntryButton entry={day} onReverse={onReverse} />
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}
