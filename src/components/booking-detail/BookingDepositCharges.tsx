// src/components/booking-detail/BookingDepositCharges.tsx
// The deposit and the extra charges, inside the booking's Money card.
// Deposit: asked, paid (held), and at check-in what covered charges / goes back.
// Charges: each one with who added it and why; removable by owners and admins.
import { PencilSimple, Plus, Prohibit, Vault } from "@phosphor-icons/react";
import StatusBadge from "@/components/ui/StatusBadge";
import type { BookingActions } from "@/hooks/booking-detail/useBookingActions";
import type { OverviewCheckIn } from "@/lib/api/bookingDetail";
import { dateTime } from "@/lib/booking-detail/format";
import type { BookingMoney } from "@/lib/booking-detail/money";
import { formatMoney } from "@/lib/fleet/constants";
import type { StatusInfo } from "@/lib/status";
import type { Booking } from "@/lib/types";

const HELD: StatusInfo = { label: "Held", tone: "info", icon: Vault };
const REMOVED: StatusInfo = { label: "Removed", tone: "neutral", icon: Prohibit };

const sectionTitle = "text-xs font-semibold uppercase tracking-wider text-ink-muted";
const smallButton =
  "inline-flex items-center gap-1.5 rounded-ui border border-surface-border bg-surface px-2.5 py-1.5 text-xs font-semibold text-ink-primary transition-colors hover:bg-surface-hover disabled:opacity-60";

function DepositSection({
  booking,
  checkin,
  money,
  actions,
}: {
  booking: Booking;
  checkin: OverviewCheckIn | null;
  money: BookingMoney;
  actions: BookingActions;
}) {
  const amount = (n: number) => formatMoney(n, money.currency);
  const asked = Number(booking.deposit_amount ?? 0);
  const checkedIn = Boolean(booking.checked_in_at);
  const cancelled = booking.status === "cancelled";
  const canChange = !checkedIn && !cancelled && !booking.is_archived;
  if (asked <= 0 && money.depositPaid <= 0 && !canChange) return null;

  const charges = (checkin?.charges ?? []).filter((c) => c.status === "active").reduce((s, c) => s + c.amount, 0);
  const used = Math.min(money.depositPaid, charges);
  const back = money.depositPaid - used;

  let line: string;
  if (asked <= 0 && money.depositPaid <= 0) {
    line = "No deposit on this booking.";
  } else if (cancelled) {
    line =
      money.depositPaid > 0
        ? `${amount(money.depositPaid)} was paid. It was settled with the cancellation.`
        : "The booking was cancelled before the deposit was paid.";
  } else if (checkedIn) {
    line =
      money.depositPaid <= 0
        ? "The deposit wasn't paid."
        : used > 0 && back > 0
          ? `${amount(used)} covered the extra charges; ${amount(back)} goes back to the client.`
          : used > 0
            ? `All ${amount(money.depositPaid)} covered the extra charges.`
            : `All ${amount(money.depositPaid)} goes back to the client.`;
  } else {
    line =
      money.depositPaid >= asked
        ? `${amount(money.depositPaid)} paid and held for the client until the car is back.`
        : money.depositPaid > 0
          ? `${amount(money.depositPaid)} of ${amount(asked)} paid. Held until the car is back.`
          : `${amount(asked)} asked, not paid yet. It's on the client's payment link next to the rent.`;
  }

  return (
    <div data-deposit>
      <div className="flex items-center justify-between gap-2">
        <h3 className={sectionTitle}>Deposit</h3>
        {canChange && (
          <button
            type="button"
            disabled={Boolean(actions.busy)}
            onClick={() => actions.open("deposit")}
            className={smallButton}
          >
            <PencilSimple size={14} weight="bold" aria-hidden="true" /> {asked > 0 ? "Change" : "Ask for a deposit"}
          </button>
        )}
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <p className="min-w-0 text-sm text-ink-secondary">{line}</p>
        {asked > 0 && !checkedIn && !cancelled && (
          <div className="flex items-center gap-3">
            <span className="text-sm font-semibold text-ink-primary">{amount(asked)}</span>
            {money.depositPaid > 0 && <StatusBadge {...HELD} />}
          </div>
        )}
      </div>
    </div>
  );
}

function ChargesSection({
  booking,
  checkin,
  money,
  actions,
}: {
  booking: Booking;
  checkin: OverviewCheckIn | null;
  money: BookingMoney;
  actions: BookingActions;
}) {
  const charges = checkin?.charges ?? [];
  const checkedIn = Boolean(booking.checked_in_at);
  if (!checkedIn && charges.length === 0) return null;
  const busy = Boolean(actions.busy);
  return (
    <div data-charges>
      <div className="flex items-center justify-between gap-2">
        <h3 className={sectionTitle}>Extra charges</h3>
        {checkedIn && !booking.is_archived && (
          <button type="button" disabled={busy} onClick={() => actions.open("add_charge")} className={smallButton}>
            <Plus size={14} weight="bold" aria-hidden="true" /> Add a charge
          </button>
        )}
      </div>
      {charges.length === 0 ? (
        <p className="mt-2 text-sm text-ink-muted">None. The car came back without extra charges.</p>
      ) : (
        <ul className="mt-2 divide-y divide-surface-border">
          {charges.map((c) => (
            <li key={c.id} className="py-3" data-charge-id={c.id}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-ink-primary">{c.label}</p>
                  <p className="text-xs text-ink-muted">
                    {dateTime(c.created_at)}
                    {c.added_by_name ? ` · Added by ${c.added_by_name}` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span
                    className={`text-sm font-semibold ${c.status === "void" ? "text-ink-subtle line-through" : "text-ink-primary"}`}
                  >
                    {formatMoney(c.amount, money.currency)}
                  </span>
                  {c.status === "void" && <StatusBadge {...REMOVED} />}
                </div>
              </div>
              {c.note && <p className="mt-1 text-xs text-ink-muted">{c.note}</p>}
              {c.status === "void" && c.void_reason && (
                <p className="mt-1 text-xs text-ink-muted">Removed: {c.void_reason}</p>
              )}
              {c.status === "active" && actions.canRefund && !booking.is_archived && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => actions.startRemoveCharge(c)}
                  className="mt-1 text-xs font-semibold text-ink-muted underline-offset-2 transition-colors hover:text-danger-text hover:underline disabled:opacity-60"
                >
                  Remove this charge
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function BookingDepositCharges(props: {
  booking: Booking;
  checkin: OverviewCheckIn | null;
  money: BookingMoney;
  actions: BookingActions;
}) {
  return (
    <>
      <DepositSection {...props} />
      <ChargesSection {...props} />
    </>
  );
}
