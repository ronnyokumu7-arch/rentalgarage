// src/components/booking-detail/BookingStartDialog.tsx
// Start the trip: type the car's mileage as it leaves (the check-in compares the
// return reading to it). When only the car checklist is unsigned, it warns first.
"use client";

import { useEffect, useState } from "react";
import { WarningCircle } from "@phosphor-icons/react";
import FormModal from "@/components/forms/FormModal";
import TextField from "@/components/forms/TextField";
import type { BookingActions, FormFailure } from "@/hooks/booking-detail/useBookingActions";
import { clientName } from "@/lib/booking-detail/format";
import type { Booking } from "@/lib/types";

export default function BookingStartDialog({
  booking,
  withoutChecklist,
  actions,
}: {
  booking: Booking;
  /** Only the car checklist is missing: the trip may start without it. */
  withoutChecklist: boolean;
  actions: BookingActions;
}) {
  const open = actions.dialog === "start";
  const last = Number(booking.vehicle?.current_mileage ?? 0);
  const [mileage, setMileage] = useState("");
  const [failure, setFailure] = useState<FormFailure | null>(null);

  useEffect(() => {
    if (!open) return;
    setMileage(last ? String(last) : "");
    setFailure(null);
  }, [open, last]);

  const value = mileage.trim() === "" ? NaN : Number(mileage);
  const valid = Number.isInteger(value) && value >= last;
  const error =
    failure?.fieldErrors?.pickup_mileage ??
    (mileage.trim() !== "" && !valid
      ? `Enter a whole number of at least ${last.toLocaleString()} km (the car's last reading).`
      : undefined);

  const submit = async () => {
    if (!valid) return;
    setFailure(null);
    const result = await actions.start(value, withoutChecklist);
    if (result) setFailure(result);
  };

  return (
    <FormModal
      open={open}
      onClose={actions.close}
      title="Start the trip"
      subtitle={`${booking.booking_number ?? `#${booking.id}`} · ${clientName(booking)}`}
      submitLabel={withoutChecklist ? "Start without checklist" : "Start trip"}
      submittingLabel="Starting…"
      submitting={actions.busy === "start"}
      error={failure && !failure.fieldErrors ? failure.message : null}
      submitDisabled={!valid}
      onSubmit={() => void submit()}
    >
      <div className="space-y-4">
        {withoutChecklist && (
          <div className="flex items-start gap-3 rounded-ui border border-warning-border bg-warning-bg p-4">
            <WarningCircle size={20} weight="fill" aria-hidden="true" className="mt-0.5 shrink-0 text-warning-text" />
            <div className="text-sm text-warning-text">
              <p className="font-semibold">The car checklist isn&apos;t signed</p>
              <p className="mt-0.5">
                At pickup the client ticks the checklist and signs it from the contract link. Without it there&apos;s no
                signed record of the car&apos;s condition.
              </p>
            </div>
          </div>
        )}
        <TextField
          label="Mileage now (km)"
          required
          inputMode="numeric"
          type="number"
          min={last}
          step={1}
          value={mileage}
          onChange={(e) => setMileage(e.target.value)}
          error={error}
          hint={`As shown on the dashboard. The car's last reading was ${last.toLocaleString()} km.`}
        />
        <p className="text-sm text-ink-muted">
          When the car comes back, you&apos;ll type its mileage again to see how far it went.
        </p>
      </div>
    </FormModal>
  );
}
