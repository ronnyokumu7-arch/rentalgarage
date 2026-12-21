// src/components/partner/car/TimeOffForm.tsx
// Ask the agency to keep the car free on some days. Nothing changes until they approve.
"use client";

import { CalendarBlank } from "@phosphor-icons/react";
import AuthTextField from "@/components/auth/AuthTextField";
import SubmitButton from "@/components/auth/SubmitButton";
import TextAreaField from "@/components/forms/TextAreaField";
import TimeOffKindPicker from "@/components/partner/car/TimeOffKindPicker";
import { useTimeOffForm } from "@/hooks/partner/portal/useTimeOffForm";
import { openDatePicker } from "@/lib/date-input";
import { plural } from "@/lib/partner/format";
import type { TimeOffRequest } from "@/lib/partner/types";

interface Props {
  ask: (data: Omit<TimeOffRequest, "vehicle_id">) => Promise<unknown>;
  asking: boolean;
}

export default function TimeOffForm({ ask, asking }: Props) {
  const form = useTimeOffForm(ask);
  return (
    <form onSubmit={form.onSubmit} className="space-y-4">
      <TimeOffKindPicker value={form.kind} onChange={form.setKind} />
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
      <div className="space-y-2">
        <SubmitButton loading={asking} loadingLabel="Sending..." disabled={!form.ready}>
          {form.ready ? `Ask for ${plural(form.days, "day")}` : "Ask for time off"}
        </SubmitButton>
        <p className="text-center text-xs text-ink-subtle">The car keeps taking bookings until your agency approves.</p>
      </div>
    </form>
  );
}
