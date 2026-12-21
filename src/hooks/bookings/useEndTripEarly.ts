// src/hooks/bookings/useEndTripEarly.ts
// Ends a running trip early with a reason. Not a react-query mutation: those
// retry on network errors, and ending a trip must never be sent twice.
"use client";

import { useCallback } from "react";
import toast from "@/lib/notifications";
import { useFormSubmission } from "@/hooks/useFormSubmission";
import { bookingsApi, type EndTripEarlyPayload } from "@/lib/api/bookings";

export function useEndTripEarly(bookingId: number, onDone?: () => void) {
  const form = useFormSubmission();
  const { run } = form;

  /** Resolves true when the trip was ended. Errors land on `error` / `fieldErrors`. */
  const submit = useCallback(
    async (payload: EndTripEarlyPayload) => {
      const ok = await run(() => bookingsApi.endEarly(bookingId, payload));
      if (ok) {
        toast.success("Trip ended early. Vehicle awaiting mileage update.");
        onDone?.();
      }
      return ok;
    },
    [run, bookingId, onDone],
  );

  return {
    submit,
    submitting: form.submitting,
    error: form.error,
    fieldErrors: form.fieldErrors,
  };
}
