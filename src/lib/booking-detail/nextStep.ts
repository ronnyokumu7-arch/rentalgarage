// src/lib/booking-detail/nextStep.ts
// The one thing to do next on a booking, shown as the main button.
import type { BookingOverview } from "@/lib/api/bookingDetail";
import { endsEarly } from "@/lib/bookings/earlyEnd";
import { isLate, isUnconfirmed, pickupMissed } from "@/lib/bookings/onTime";
import { dateTime, returnAt } from "@/lib/booking-detail/format";
import { formatMoney } from "@/lib/fleet/constants";
import type { BookingMoney } from "@/lib/booking-detail/money";
import type { Booking } from "@/lib/types";

export type NextStepKey =
  | "confirm"
  | "make_contract"
  | "send_contract"
  | "record_payment"
  | "check_payment"
  | "open_client"
  | "open_car"
  | "start"
  | "check_in"
  | "pay_back";

export interface NextStep {
  key: NextStepKey;
  label: string;
  /** One short line under the stage bar saying why. */
  why: string;
}

export function nextStep(
  booking: Booking,
  overview: BookingOverview | null,
  money: BookingMoney,
  /** Owners and admins record money paid back; others are told who to ask. */
  canRefund = true
): NextStep | null {
  if (!overview) return null;
  // A car that came back is checked in first: the deposit is settled there.
  if (booking.status === "completed" && !booking.checked_in_at && !booking.is_archived) {
    return {
      key: "check_in",
      label: "Check the car in",
      why: "The trip has ended. Record the mileage, any extra charges and what happens to the deposit.",
    };
  }
  // Money owed back comes first, whatever stage the booking is at (even archived).
  if (money.refundOwed > 0) {
    const owed = formatMoney(money.refundOwed, money.currency);
    return {
      key: "pay_back",
      label: canRefund ? "Record refund" : "See refund",
      why: canRefund
        ? booking.checked_in_at && money.depositPaid > 0
          ? `${owed} of the deposit goes back to the client. Pay it back, then record it here.`
          : `The client paid ${owed} more than this booking costs now. Pay it back, then record it here.`
        : `The client is owed ${owed} back. Ask the owner or an admin to pay it back and record it.`,
    };
  }
  if (booking.is_archived) return null;
  const blockers = overview.readiness.blockers;

  switch (booking.status) {
    case "pending":
      return {
        key: "confirm",
        label: "Confirm booking",
        why: isUnconfirmed(booking)
          ? "The pickup passed before this was confirmed, so the car is free for other bookings. Give it new dates or another car with Edit booking, then confirm it, or cancel it. It cancels itself after its end date."
          : "Confirm it once the car and dates are agreed.",
      };
    case "confirmed":
      if (blockers.includes("contract")) {
        return overview.contract
          ? { key: "send_contract", label: "Send contract", why: "The client must sign the contract before pickup." }
          : { key: "make_contract", label: "Make contract", why: "Every trip needs a signed contract." };
      }
      if (blockers.includes("payment")) {
        return money.waitingCount > 0
          ? {
              key: "check_payment",
              label: "Check payment",
              why: "The client says they paid. Check it arrived, then confirm it.",
            }
          : {
              key: "record_payment",
              label: "Record payment",
              why: "At least part of the total must be paid before pickup. Record money you received, or send the payment link.",
            };
      }
      if (blockers.includes("client")) {
        return { key: "open_client", label: "Open client", why: "The client's account isn't active." };
      }
      if (blockers.includes("vehicle")) {
        return { key: "open_car", label: "Open car", why: "The car is still out on another trip, or in the garage." };
      }
      return blockers.includes("handover")
        ? {
            key: "start",
            label: "Start trip",
            why: "At pickup the client signs the car checklist from the contract link, then start the trip.",
          }
        : {
            key: "start",
            label: "Start trip",
            why: pickupMissed(booking)
              ? "The pickup time has passed. Start the trip if the client has the car, or cancel it as a no-show."
              : "Everything is ready. Start the trip when the client collects the car.",
          };
    case "active":
      return {
        key: "check_in",
        label: "Return the car",
        why: isLate(booking)
          ? `The car was due back ${dateTime(returnAt(booking))}. Return it, or use Change dates if the client is keeping it longer.`
          : endsEarly(booking)
            ? `Due back ${dateTime(returnAt(booking))}. If it comes back sooner, return it and choose a reason.`
            : "When the car is back, record its mileage, any extra charges and the deposit.",
      };
    case "completed":
      return money.state === "owes"
        ? {
            key: "record_payment",
            label: "Record payment",
            why: `The client still owes ${formatMoney(money.clientOwes, money.currency)}. Record money you received, or send the payment link.`,
          }
        : null;
    default:
      return null;
  }
}
