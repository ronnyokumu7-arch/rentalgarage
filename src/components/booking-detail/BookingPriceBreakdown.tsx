// src/components/booking-detail/BookingPriceBreakdown.tsx
// How the booking's price came about once it was changed: the original price at
// the daily rate on file, the discount or price adjustment, and what it costs now.
import type { BookingMoney } from "@/lib/booking-detail/money";
import { formatMoney } from "@/lib/fleet/constants";
import type { Booking } from "@/lib/types";

function Row({ label, hint, value, strong }: { label: string; hint?: string; value: string; strong?: boolean }) {
  return (
    <div className="flex items-start justify-between gap-3 py-2">
      <dt className="min-w-0">
        <span className={`text-sm ${strong ? "font-semibold text-ink-primary" : "text-ink-muted"}`}>{label}</span>
        {hint && <span className="block text-xs text-ink-muted">{hint}</span>}
      </dt>
      <dd className="shrink-0 text-sm font-semibold text-ink-primary">{value}</dd>
    </div>
  );
}

export default function BookingPriceBreakdown({ booking, money }: { booking: Booking; money: BookingMoney }) {
  const { originalPrice, priceChange, discount } = money;
  if (originalPrice == null || booking.status === "cancelled" || (!priceChange && !discount)) return null;

  const amount = (n: number) => formatMoney(n, money.currency);
  const signed = (n: number) => `${n < 0 ? "−" : "+"} ${amount(Math.abs(n))}`;
  const rate = Number(booking.daily_rate || 0);
  // A chauffeur booking priced per day: the car's rate plus the driver's fee.
  const driverRate = Number(booking.service_details?.driver_rate || 0);
  const days = booking.billable_days ?? 0;
  const rental = (rate + driverRate) * days;
  const perDay = driverRate > 0 ? `Car ${amount(rate)} + driver ${amount(driverRate)} a day` : `${amount(rate)} a day`;
  const hint =
    rental > 0 && rental <= originalPrice
      ? `${perDay} × ${days} ${days === 1 ? "day" : "days"}${rental < originalPrice ? ", plus fees" : ""}`
      : undefined;

  return (
    <div>
      <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">Price</h3>
      <dl className="mt-1 divide-y divide-surface-border">
        <Row label="Original price" hint={hint} value={amount(originalPrice)} />
        {priceChange !== 0 && <Row label="Price adjustment" value={signed(priceChange)} />}
        {discount > 0 && <Row label="Discount" value={signed(-discount)} />}
        <Row label="New price" value={amount(money.rent)} strong />
      </dl>
    </div>
  );
}
