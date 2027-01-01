// src/hooks/booking-detail/useGiveBack.ts
// Giving a client money back when nothing is owed (a late car, a complaint): the
// booking's invoice drops by that much and the refund is recorded together, so the
// money still adds up. Owners and admins only, like every refund.
"use client";

import { useState, type Dispatch, type SetStateAction } from "react";
import type { FormFailure } from "@/hooks/booking-detail/useBookingActions";
import { getApiErrorMessage, getApiFieldErrors } from "@/lib/api-error";
import { refundsApi, type GiveBackInput } from "@/lib/api/refunds";
import { formatMoney } from "@/lib/fleet/constants";
import toast from "@/lib/notifications";

export function useGiveBack(
  bookingId: number,
  currency: string,
  reload: (silent?: boolean) => Promise<void>,
  /** Owned by the page, so live updates can pause while the window is open. */
  [open, setOpen]: [boolean, Dispatch<SetStateAction<boolean>>]
) {
  const [busy, setBusy] = useState(false);

  const submit = async (input: GiveBackInput): Promise<FormFailure | null> => {
    if (busy) return null;
    setBusy(true);
    try {
      await refundsApi.giveBack(bookingId, input);
      toast.success(`${formatMoney(input.amount, currency)} given back and recorded.`);
      setOpen(false);
      await reload(true);
      return null;
    } catch (error) {
      return {
        message: getApiErrorMessage(error, "We couldn't give this money back."),
        fieldErrors: getApiFieldErrors(error),
      } as FormFailure;
    } finally {
      setBusy(false);
    }
  };

  return { open, busy, show: () => setOpen(true), close: () => setOpen(false), submit };
}

export type GiveBack = ReturnType<typeof useGiveBack>;
