// src/lib/booking-detail/readiness.ts
// "Ready for handover": the same checks Start trip runs, in plain words, each
// with a way to fix it. Shown before the trip starts.
import type { BookingOverview } from "@/lib/api/bookingDetail";
import type { ProtectionItem, ProtectionLevel } from "@/hooks/my-profile/useAccountProtection";
import { shortDate } from "@/lib/client-profile/format";
import { formatMoney } from "@/lib/fleet/constants";
import type { BookingMoney } from "@/lib/booking-detail/money";
import type { Booking } from "@/lib/types";

export interface HandoverReadiness {
  items: ProtectionItem[];
  score: number;
  total: number;
  level: ProtectionLevel;
  ready: boolean;
  /** Only the handover signature is missing: the trip may start without it after a warning. */
  onlyHandoverMissing: boolean;
}

/** Shown while the booking hasn't started (pending or confirmed). */
export const showsHandoverChecklist = (booking: Booking) =>
  !booking.is_archived && (booking.status === "pending" || booking.status === "confirmed");

function contractDetail(overview: BookingOverview): string {
  const c = overview.contract;
  if (!c) return "No contract yet. Make it, then send it to the client to sign.";
  if (overview.readiness.contract_signed) {
    const at = c.client_signed_at ?? c.signed_at;
    return at ? `Signed by the client on ${shortDate(at)}.` : "Signed by the client.";
  }
  if (c.status === "sent") return "Sent. Waiting for the client to sign.";
  return "Ready, but not sent yet. Send it to the client to sign.";
}

export function handoverReadiness(
  booking: Booking,
  overview: BookingOverview | null,
  money: BookingMoney
): HandoverReadiness {
  if (!overview) {
    return { items: [], score: 0, total: 1, level: "attention", ready: false, onlyHandoverMissing: false };
  }
  const r = overview.readiness;
  const items: ProtectionItem[] = [];

  if (booking.status === "pending") {
    items.push({
      key: "confirmed",
      label: "Booking confirmed",
      detail: "Confirm the booking once the car and dates are agreed.",
      done: false,
      fixHref: "#booking-actions",
      fixLabel: "Confirm it",
    });
  }
  items.push({
    key: "contract",
    label: "Contract signed",
    detail: contractDetail(overview),
    done: r.contract_signed,
    fixHref: "#booking-contract",
    fixLabel: overview.contract ? "Send the contract" : "Make the contract",
  });
  if (r.handover_needed) {
    items.push({
      key: "handover",
      label: "Car checklist signed",
      detail: r.handover_signed
        ? "The client checked the car and signed at pickup."
        : "The client ticks the car's checklist and signs it at pickup, from the contract link.",
      done: r.handover_signed,
      fixHref: "#booking-contract",
      fixLabel: "Open the contract link",
    });
  }
  items.push({
    key: "payment",
    label: "Money received",
    detail: r.payment_recorded
      ? `${formatMoney(money.received, money.currency)} received so far.`
      : money.waitingCount > 0
        ? "The client reported a payment. Check it arrived, then confirm it."
        : "Nothing received yet. At least part of the total must be paid before pickup.",
    done: r.payment_recorded,
    fixHref: "#booking-money",
    fixLabel: money.waitingCount > 0 ? "Check the payment" : "Record a payment",
  });
  items.push({
    key: "client",
    label: "Client can rent",
    detail: r.client_active ? "Their account is active." : "Their account isn't active. Open their page to fix it.",
    done: r.client_active,
    fixHref: `/dashboard/clients/${booking.client_id}`,
    fixLabel: "Open the client",
  });
  items.push({
    key: "vehicle",
    label: "Car is free",
    detail: r.vehicle_available
      ? "The car is available for this trip."
      : "The car isn't here yet: it's on another trip, in the garage or not active.",
    done: r.vehicle_available,
    fixHref: `/dashboard/fleet/${booking.vehicle_id}`,
    fixLabel: "Open the car",
  });

  const score = items.filter((i) => i.done).length;
  const missing = items.filter((i) => !i.done).map((i) => i.key);
  const onlyHandoverMissing = missing.length === 1 && missing[0] === "handover";
  const level: ProtectionLevel = missing.length === 0 ? "strong" : onlyHandoverMissing ? "good" : "attention";
  return { items, score, total: items.length, level, ready: true, onlyHandoverMissing };
}
