// src/components/bookings/EndTripEarlyModal.tsx
// Ends a running trip before its scheduled return. The reason is required:
// a car fault changes how a partner's car earns for the last day.
"use client";

import { useState } from "react";
import FormModal from "@/components/forms/FormModal";
import SelectField from "@/components/forms/SelectField";
import TextAreaField from "@/components/forms/TextAreaField";
import { useEndTripEarly } from "@/hooks/bookings/useEndTripEarly";
import { EARLY_END_OPTIONS } from "@/lib/bookings/earlyEnd";
import type { Booking, EarlyEndReason } from "@/lib/types";

interface EndTripEarlyModalProps {
  booking: Booking;
  onClose: () => void;
  onEnded?: () => void;
}

export default function EndTripEarlyModal({ booking, onClose, onEnded }: EndTripEarlyModalProps) {
  const [reason, setReason] = useState<EarlyEndReason | "">("");
  const [note, setNote] = useState("");
  const action = useEndTripEarly(booking.id, () => {
    onEnded?.();
    onClose();
  });
  const chosen = EARLY_END_OPTIONS.find((option) => option.value === reason);
  const noteRequired = reason === "other";

  const submit = () => {
    if (!reason) return;
    void action.submit({ reason, note: note.trim() || undefined });
  };

  return (
    <FormModal
      open
      onClose={onClose}
      title="End trip early"
      subtitle={booking.booking_number ?? undefined}
      submitLabel="End trip"
      submittingLabel="Ending trip…"
      tone="danger"
      submitting={action.submitting}
      error={action.error}
      submitDisabled={!reason || (noteRequired && !note.trim())}
      onSubmit={submit}
    >
      <p className="text-sm text-ink-secondary">
        The car is marked as returned now and becomes available again.
      </p>
      <SelectField
        label="Why is the trip ending early?"
        required
        placeholder="Choose a reason"
        options={EARLY_END_OPTIONS.map(({ value, label }) => ({ value, label }))}
        value={reason}
        onChange={(e) => setReason(e.target.value as EarlyEndReason)}
        hint={chosen?.hint}
        error={action.fieldErrors.reason}
      />
      <TextAreaField
        label={noteRequired ? "Note" : "Note (optional)"}
        required={noteRequired}
        maxLength={500}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        error={action.fieldErrors.note}
      />
    </FormModal>
  );
}
