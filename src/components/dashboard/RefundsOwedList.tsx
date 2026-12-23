// src/components/dashboard/RefundsOwedList.tsx
// "Needs attention → Refunds": bookings where money is owed back to the client.
// Each row opens the booking, where the refund is recorded.
import Link from "next/link";
import { ArrowUUpLeft, CaretRight } from "@phosphor-icons/react/ssr";
import type { OwedRefund } from "@/lib/api/bookingDetail";
import { formatMoney } from "@/lib/fleet/constants";

const SHOWN = 3;

export default function RefundsOwedList({ items }: { items: OwedRefund[] }) {
  return (
    <div className="space-y-1.5">
      {items.slice(0, SHOWN).map((r) => (
        <Link
          key={r.booking_id}
          href={`/dashboard/bookings/${r.booking_id}`}
          className="group flex items-center gap-2.5 rounded-ui border border-warning-border bg-warning-bg p-2 transition-colors hover:border-warning"
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-ui bg-surface text-warning-text">
            <ArrowUUpLeft size={14} weight="bold" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-xs font-semibold text-ink-primary">{r.client_name ?? "Client"}</span>
            <span className="block truncate text-2xs text-ink-muted">
              {r.booking_number ? `${r.booking_number} · ` : ""}Pay back
            </span>
          </span>
          <span className="shrink-0 text-xs font-bold text-warning-text">{formatMoney(r.amount, r.currency_code)}</span>
          <CaretRight
            size={12}
            aria-hidden="true"
            className="shrink-0 text-ink-subtle transition-transform group-hover:translate-x-0.5"
          />
        </Link>
      ))}
      {items.length > SHOWN && (
        <p className="pt-0.5 text-2xs font-semibold text-ink-muted">
          And {items.length - SHOWN} more {items.length - SHOWN === 1 ? "booking" : "bookings"} to pay back.
        </p>
      )}
    </div>
  );
}
