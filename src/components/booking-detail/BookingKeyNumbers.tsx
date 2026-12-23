// src/components/booking-detail/BookingKeyNumbers.tsx
// The four numbers that matter: total, received, what's left, and time.
import { CalendarBlank, Coins, HandCoins, Scales } from "@phosphor-icons/react";
import StatTile from "@/components/my-profile/StatTile";
import { dayCount, fromNow, pickupAt, returnAt, tripDays } from "@/lib/booking-detail/format";
import type { BookingMoney } from "@/lib/booking-detail/money";
import { formatMoney } from "@/lib/fleet/constants";
import type { Booking } from "@/lib/types";

function timeTile(booking: Booking): { label: string; value: string; hint: string; alert?: boolean } {
  const now = Date.now();
  const back = new Date(returnAt(booking)).getTime();
  if (booking.status === "active") {
    return back < now
      ? {
          label: "Overdue",
          value: fromNow(returnAt(booking)).replace(" ago", ""),
          hint: "Past the return time",
          alert: true,
        }
      : { label: "Time left", value: fromNow(returnAt(booking)).replace("in ", ""), hint: "Until the car is due back" };
  }
  if (booking.status === "pending" || booking.status === "confirmed") {
    const start = new Date(pickupAt(booking)).getTime();
    return start > now
      ? { label: "Pickup", value: fromNow(pickupAt(booking)), hint: dayCount(tripDays(booking)) + " booked" }
      : { label: "Pickup", value: "Due now", hint: "The pickup time has passed", alert: true };
  }
  return { label: "Length", value: dayCount(tripDays(booking)), hint: "Days charged" };
}

export default function BookingKeyNumbers({
  booking,
  money,
  failed,
}: {
  booking: Booking;
  money: BookingMoney;
  failed: boolean;
}) {
  const time = timeTile(booking);
  const balanceTile =
    booking.status === "cancelled" && money.state !== "refund"
      ? {
          label: "Balance",
          value: money.received - money.refunded > 0 ? "To agree" : "Nothing due",
          hint: "The booking was cancelled",
          alert: money.received - money.refunded > 0,
        }
      : money.state === "refund"
        ? {
            label: "You owe the client",
            value: formatMoney(money.refundOwed, money.currency),
            hint: "To pay back",
            alert: true,
          }
        : money.state === "owes"
          ? {
              label: "Client owes",
              value: formatMoney(money.clientOwes, money.currency),
              hint: money.waitingCount
                ? `${formatMoney(money.waiting, money.currency)} reported, to confirm`
                : "Still to pay",
              alert: money.waitingCount > 0,
            }
          : { label: "Balance", value: "All settled", hint: "Nothing left to pay" };

  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      <StatTile
        icon={Coins}
        label="Total"
        value={formatMoney(money.charged, money.currency)}
        hint={money.invoiced ? "Invoiced" : "Not invoiced yet"}
      />
      <StatTile
        icon={HandCoins}
        label="Received"
        value={failed ? "—" : formatMoney(money.received, money.currency)}
        hint={
          failed
            ? "Not available right now"
            : money.refunded > 0
              ? `${formatMoney(money.refunded, money.currency)} paid back`
              : "Confirmed payments"
        }
      />
      <StatTile
        icon={Scales}
        label={balanceTile.label}
        value={failed ? "—" : balanceTile.value}
        hint={failed ? "Not available right now" : balanceTile.hint}
        alert={!failed && balanceTile.alert}
      />
      <StatTile icon={CalendarBlank} label={time.label} value={time.value} hint={time.hint} alert={time.alert} />
    </div>
  );
}
