// src/components/partner/car/TimeOffForm.tsx
// Ask the agency to keep the car free on some days. Nothing changes until they approve.
// On a monthly car the partner sees what personal days cost before asking.
"use client";

import { CalendarBlank, Info } from "@phosphor-icons/react";
import AuthTextField from "@/components/auth/AuthTextField";
import SubmitButton from "@/components/auth/SubmitButton";
import TextAreaField from "@/components/forms/TextAreaField";
import TimeOffKindPicker from "@/components/partner/car/TimeOffKindPicker";
import { useTimeOffForm } from "@/hooks/partner/portal/useTimeOffForm";
import { openDatePicker } from "@/lib/date-input";
import { money, plural } from "@/lib/partner/format";
import { personalCost } from "@/lib/partner/pay";
import type { TimeOffRequest } from "@/lib/partner/types";

interface Props {
  ask: (data: Omit<TimeOffRequest, "vehicle_id">) => Promise<unknown>;
  asking: boolean;
  personalPrice: string | null;
}

/** What these days mean for the partner's pay, in one sentence. */
function payNote(kind: TimeOffRequest["kind"], days: number, price: string | null): string {
  if (!price) return "Your car earns nothing on these days, and nothing is charged.";
  if (kind === "service") return "Service days are free. Your car keeps earning its monthly pay.";
  const cost = personalCost(kind, Math.max(days, 1), price);
  return days > 0
    ? `${plural(days, "day")} of personal use cost ${money(cost)}, taken from your pay. Your car keeps earning its monthly pay.`
    : `Each personal-use day costs ${money(price)}, taken from your pay. Your car keeps earning its monthly pay.`;
}

export default function TimeOffForm({ ask, asking, personalPrice }: Props) {
  const form = useTimeOffForm(ask);
  const cost = personalCost(form.kind, form.days, personalPrice);
  return (
    <form onSubmit={form.onSubmit} className="space-y-4">
      <TimeOffKindPicker value={form.kind} onChange={form.setKind} personalPrice={personalPrice} />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
        <AuthTextField
          label="First day"
          icon={CalendarBlank}
          type="date"
          min={form.today}
          max={form.maxStart}
          value={form.startsOn}
          onChange={(e) => form.changeStart(e.target.value)}
          onClick={(e) => openDatePicker(e.currentTarget)}
          error={form.startError}
        />
        <AuthTextField
          label="Last day"
          icon={CalendarBlank}
          type="date"
          min={form.startsOn || form.today}
          value={form.endsOn}
          onChange={(e) => form.setEndsOn(e.target.value)}
          onClick={(e) => openDatePicker(e.currentTarget)}
          error={form.endError}
        />
      </div>
      <TextAreaField
        label="Note for your agency"
        rows={2}
        maxLength={500}
        value={form.note}
        onChange={(e) => form.setNote(e.target.value)}
        placeholder={form.kind === "service" ? "e.g. Full service and new brake pads" : "Optional"}
      />
      <p className="flex items-start gap-2 rounded-ui bg-surface-sunken px-3 py-2.5 text-xs text-ink-secondary">
        <Info size={14} weight="bold" aria-hidden="true" className="mt-0.5 shrink-0 text-info" />
        {payNote(form.kind, form.ready ? form.days : 0, personalPrice)}
      </p>
      <div className="space-y-2">
        <SubmitButton loading={asking} loadingLabel="Sending..." disabled={!form.ready}>
          {form.ready
            ? `Ask for ${plural(form.days, "day")}${cost !== null ? ` · ${money(cost)}` : ""}`
            : "Ask for time off"}
        </SubmitButton>
        <p className="text-center text-xs text-ink-subtle">The car keeps taking bookings until your agency approves.</p>
      </div>
    </form>
  );
}
