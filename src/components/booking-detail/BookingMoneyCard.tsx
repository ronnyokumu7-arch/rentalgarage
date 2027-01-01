// src/components/booking-detail/BookingMoneyCard.tsx
// The booking's money in one story: who owes whom, the invoice, every payment and
// every refund (money paid back, kept as its own record).
import {
  ArrowUUpLeft,
  Check,
  CheckCircle,
  Clock,
  DownloadSimple,
  HandCoins,
  Link as LinkIcon,
  Prohibit,
  SealCheck,
  Wallet,
  WarningCircle,
} from "@phosphor-icons/react";
import PortalCard from "@/components/partner/shared/PortalCard";
import StatusBadge from "@/components/ui/StatusBadge";
import Button from "@/components/ui/Button";
import type { BookingActions } from "@/hooks/booking-detail/useBookingActions";
import type { BookingOverview, OverviewReceipt } from "@/lib/api/bookingDetail";
import { dateTime } from "@/lib/booking-detail/format";
import { countedInvoices, invoicePurpose, PAYMENT_METHOD_LABEL, type BookingMoney } from "@/lib/booking-detail/money";
import BookingDepositCharges from "@/components/booking-detail/BookingDepositCharges";
import BookingPriceBreakdown from "@/components/booking-detail/BookingPriceBreakdown";
import { formatMoney } from "@/lib/fleet/constants";
import { INVOICE_STATUS, PAYMENT_STATUS, statusOf, type StatusInfo } from "@/lib/status";
import type { Booking } from "@/lib/types";
import { invoiceDocumentWord } from "@/lib/invoice-document";

/** A reported payment the agency turned down (stored as "failed"). */
const TURNED_DOWN: StatusInfo = { label: "Turned down", tone: "danger", icon: Prohibit };
const PAID_BACK: StatusInfo = { label: "Paid back", tone: "success", icon: ArrowUUpLeft };
const UNDONE: StatusInfo = { label: "Undone", tone: "neutral", icon: Prohibit };
/** Overpaid money the agency decided not to refund (no money moved). */
const KEPT: StatusInfo = { label: "Kept, no refund", tone: "info", icon: HandCoins };

/** A kept receipt that no longer stands, in words (a valid one needs none). */
const RECEIPT_NOTE: Record<OverviewReceipt["status"], string | null> = {
  valid: null,
  replaced: "Receipt replaced: the bill changed after it was paid",
  cancelled: "Receipt cancelled",
};

/** Opens a receipt exactly as first printed and kept (nothing when none was kept). */
function OriginalButton({
  receipt,
  busy,
  actions,
}: {
  receipt: OverviewReceipt | undefined;
  busy: boolean;
  actions: BookingActions;
}) {
  if (!receipt) return null;
  return (
    <Button
      variant="ghost"
      size="sm"
      icon={SealCheck}
      disabled={busy}
      loading={actions.busy === `receipt_original_${receipt.id}`}
      onClick={() => void actions.downloadReceiptOriginal(receipt)}
    >
      Original
    </Button>
  );
}

interface Props {
  booking: Booking;
  overview: BookingOverview | null;
  money: BookingMoney;
  failed: boolean;
  actions: BookingActions;
  /** Give money back on a booking that is paid in full (see BookingGiveBackDialog). */
  onGiveBack?: () => void;
}

function Headline({
  money,
  cancelled,
  checkedIn,
  canRefund,
}: {
  money: BookingMoney;
  cancelled: boolean;
  checkedIn: boolean;
  canRefund: boolean;
}) {
  const amount = (n: number) => formatMoney(n, money.currency);
  const kept = money.received - money.refunded;
  const keptNote = money.keptNoRefund > 0 ? ` ${amount(money.keptNoRefund)} was kept, no refund.` : "";
  if (money.refundOwed > 0) {
    return (
      <div className="flex items-start gap-3 rounded-ui border border-warning-border bg-warning-bg p-4">
        <WarningCircle size={22} weight="fill" aria-hidden="true" className="mt-0.5 shrink-0 text-warning-text" />
        <div>
          <p className="text-base font-bold text-warning-text">You owe the client {amount(money.refundOwed)}</p>
          <p className="mt-0.5 text-sm text-warning-text">
            {checkedIn && money.depositPaid > 0
              ? "What's left of the deposit after any extra charges."
              : `They paid ${amount(money.bookingReceived ?? kept)} and this booking now costs ${amount(money.bookingCharged ?? money.charged)}.`}
            {keptNote}{" "}
            {canRefund
              ? "Pay it back and record it here, or choose Don't refund if you agreed otherwise."
              : "Ask the owner or an admin to pay it back and record it."}
          </p>
          {money.clientOwes > 0 && (
            <p className="mt-2 text-sm font-semibold text-warning-text">
              The client still owes {amount(money.clientOwes)}
              {money.depositAsked > money.depositPaid ? " for the deposit" : ""}. Overpaid rent doesn&apos;t pay it:
              it&apos;s on their payment link.
            </p>
          )}
        </div>
      </div>
    );
  }
  if (cancelled && money.state === "owes") {
    return (
      <div className="flex items-start gap-3 rounded-ui border border-surface-border bg-surface-sunken p-4">
        <Clock size={22} weight="fill" aria-hidden="true" className="mt-0.5 shrink-0 text-primary" />
        <div>
          <p className="text-base font-bold text-ink-primary">Client owes {amount(money.clientOwes)}</p>
          <p className="mt-0.5 text-sm text-ink-muted">
            Cancellation fee of {amount(money.charged)}
            {kept > 0 ? `, ${amount(kept)} already paid` : ""}. The payment link asks for the fee only.
          </p>
        </div>
      </div>
    );
  }
  if (cancelled && money.charged > 0) {
    return (
      <div className="flex items-start gap-3 rounded-ui border border-success-border bg-success-bg p-4">
        <CheckCircle size={22} weight="fill" aria-hidden="true" className="mt-0.5 shrink-0 text-success-text" />
        <div>
          <p className="text-base font-bold text-success-text">Cancellation fee settled</p>
          <p className="mt-0.5 text-sm text-success-text">
            {amount(money.charged)} kept as the cancellation fee
            {money.refunded > 0 ? ` and ${amount(money.refunded)} paid back` : ""}.{keptNote} Nothing owed either way.
          </p>
        </div>
      </div>
    );
  }
  if (cancelled) {
    return (
      <div className="flex items-start gap-3 rounded-ui border border-surface-border bg-surface-sunken p-4">
        <CheckCircle size={22} weight="fill" aria-hidden="true" className="mt-0.5 shrink-0 text-ink-subtle" />
        <div>
          <p className="text-base font-bold text-ink-primary">Nothing owed either way</p>
          <p className="mt-0.5 text-sm text-ink-muted">
            {money.refunded > 0 || money.keptNoRefund > 0
              ? `Cancelled free.${money.refunded > 0 ? ` ${amount(money.refunded)} was paid back to the client.` : ""}${keptNote}`
              : "Cancelled free, before any money came in."}
          </p>
        </div>
      </div>
    );
  }
  if (money.state === "owes") {
    return (
      <div className="flex items-start gap-3 rounded-ui border border-surface-border bg-surface-sunken p-4">
        <Clock size={22} weight="fill" aria-hidden="true" className="mt-0.5 shrink-0 text-primary" />
        <div>
          <p className="text-base font-bold text-ink-primary">Client owes {amount(money.clientOwes)}</p>
          <p className="mt-0.5 text-sm text-ink-muted">
            {amount(kept)} of {amount(money.charged)} received
            {money.depositAsked > 0 && !checkedIn
              ? ` (${amount(money.rent)} rent and a ${amount(money.depositAsked)} deposit).`
              : money.extras > 0
                ? ` (including ${amount(money.extras)} of extra charges).`
                : "."}
            {money.waitingCount > 0 && ` ${amount(money.waiting)} reported by the client, waiting for your check.`}
          </p>
        </div>
      </div>
    );
  }
  return (
    <div className="flex items-start gap-3 rounded-ui border border-success-border bg-success-bg p-4">
      <CheckCircle size={22} weight="fill" aria-hidden="true" className="mt-0.5 shrink-0 text-success-text" />
      <div>
        <p className="text-base font-bold text-success-text">All settled</p>
        <p className="mt-0.5 text-sm text-success-text">
          {money.refunded > 0 || money.keptNoRefund > 0
            ? `${amount(money.received)} received${money.refunded > 0 ? ` and ${amount(money.refunded)} paid back` : ""}.${keptNote} Nothing owed either way.`
            : `${amount(money.received)} received. Nothing left to pay.`}
        </p>
      </div>
    </div>
  );
}

export default function BookingMoneyCard({ booking, overview, money, failed, actions, onGiveBack }: Props) {
  const closed = booking.status === "cancelled" || booking.is_archived;
  const invoices = overview ? countedInvoices(overview) : [];
  const payments = overview?.payments ?? [];
  const refunds = overview?.refunds ?? [];
  // Newest first from the server: the first match is the latest kept receipt.
  const receipts = overview?.receipts ?? [];
  const paidReceipt = (invoiceId: number) => receipts.find((r) => r.kind === "paid" && r.invoice_id === invoiceId);
  const paymentReceipt = (paymentId: number) => receipts.find((r) => r.payment_id === paymentId);
  const busy = Boolean(actions.busy);

  return (
    <div id="booking-money" className="scroll-mt-24">
      <PortalCard
        icon={Wallet}
        title="Money"
        description="What the client pays, what came in, and what's left."
        footer={
          !failed && overview && money.refundOwed > 0 && actions.canRefund ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-ink-muted">
                Sent the money back by M-Pesa, bank or cash? Record it so the books match.
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => actions.open("keep_refund")}
                  className="inline-flex items-center gap-2 rounded-ui border border-surface-border bg-surface px-3 py-2 text-sm font-semibold text-ink-primary transition-colors hover:bg-surface-hover disabled:opacity-60"
                >
                  <HandCoins size={16} weight="bold" aria-hidden="true" /> Don&apos;t refund
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => actions.open("record_refund")}
                  className="inline-flex items-center gap-2 rounded-ui bg-primary px-3 py-2 text-sm font-semibold text-on-brand transition-opacity hover:opacity-90 disabled:opacity-60"
                >
                  <ArrowUUpLeft size={16} weight="bold" aria-hidden="true" /> Record refund
                </button>
              </div>
            </div>
          ) : !failed && overview && !booking.is_archived && money.clientOwes > 0 ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-ink-muted">
                Got money in cash, M-Pesa or bank? Record it. Or send the client the payment link.
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void actions.copyPaymentLink()}
                  className="inline-flex items-center gap-2 rounded-ui border border-surface-border bg-surface px-3 py-2 text-sm font-semibold text-ink-primary transition-colors hover:bg-surface-hover disabled:opacity-60"
                >
                  <LinkIcon size={16} weight="bold" aria-hidden="true" /> Copy payment link
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => actions.open("record_payment")}
                  className="inline-flex items-center gap-2 rounded-ui bg-primary px-3 py-2 text-sm font-semibold text-on-brand transition-opacity hover:opacity-90 disabled:opacity-60"
                >
                  <HandCoins size={16} weight="bold" aria-hidden="true" /> Record payment
                </button>
              </div>
            </div>
          ) : !failed &&
            overview &&
            !closed &&
            onGiveBack &&
            actions.canRefund &&
            money.refundOwed <= 0 &&
            money.clientOwes <= 0 &&
            money.rent > 0 &&
            money.received - money.refunded > 0 ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-ink-muted">
                Paid in full. Giving the client some money back, for a late car or a complaint?
              </p>
              <button
                type="button"
                disabled={busy}
                onClick={onGiveBack}
                className="inline-flex items-center gap-2 rounded-ui border border-surface-border bg-surface px-3 py-2 text-sm font-semibold text-ink-primary transition-colors hover:bg-surface-hover disabled:opacity-60"
              >
                <ArrowUUpLeft size={16} weight="bold" aria-hidden="true" /> Give money back
              </button>
            </div>
          ) : undefined
        }
      >
        {failed ? (
          <p className="text-sm text-ink-muted">
            Money details aren&apos;t available right now. Refresh the page to try again.
          </p>
        ) : !overview ? (
          <div className="h-20 animate-pulse rounded-ui bg-surface-sunken" aria-label="Loading money" />
        ) : (
          <div className="space-y-5">
            <Headline
              money={money}
              cancelled={booking.status === "cancelled"}
              checkedIn={Boolean(booking.checked_in_at)}
              canRefund={actions.canRefund}
            />

            <BookingPriceBreakdown booking={booking} money={money} />

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">Invoice</h3>
              {invoices.length === 0 ? (
                <p className="mt-2 text-sm text-ink-muted">
                  {booking.status === "cancelled"
                    ? "No invoice. The booking was cancelled free."
                    : `No invoice yet. Copying the payment link makes one for ${formatMoney(money.charged, money.currency)}.`}
                </p>
              ) : (
                <ul className="mt-2 divide-y divide-surface-border">
                  {invoices.map((inv) => {
                    const kept = paidReceipt(inv.id);
                    const note = kept ? RECEIPT_NOTE[kept.status] : null;
                    return (
                      <li key={inv.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                        <div className="min-w-0">
                          <p className="font-mono text-sm font-semibold text-ink-primary">{inv.invoice_number}</p>
                          <p className="text-xs text-ink-muted">
                            {invoicePurpose(inv)} · {inv.due_date ? `Due ${dateTime(inv.due_date)}` : "No due date"}
                            {note && ` · ${note}`}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-sm font-semibold text-ink-primary">
                            {formatMoney(inv.amount_due, inv.currency_code)}
                          </span>
                          <StatusBadge {...statusOf(INVOICE_STATUS, inv.status)} />
                          <Button
                            variant="ghost"
                            size="sm"
                            icon={DownloadSimple}
                            disabled={busy}
                            loading={actions.busy === `invoice_pdf_${inv.id}`}
                            onClick={() => void actions.downloadInvoice(inv)}
                          >
                            {invoiceDocumentWord(inv)}
                          </Button>
                          {kept && <OriginalButton receipt={kept} busy={busy} actions={actions} />}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <BookingDepositCharges
              booking={booking}
              checkin={overview.checkin ?? null}
              money={money}
              actions={actions}
            />

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">Payments</h3>
              {payments.length === 0 ? (
                <p className="mt-2 text-sm text-ink-muted">No payments yet.</p>
              ) : (
                <ul className="mt-2 divide-y divide-surface-border">
                  {payments.map((p) => (
                    <li key={p.id} className="py-3" data-payment-id={p.id}>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-ink-primary">
                            {PAYMENT_METHOD_LABEL[p.method] ?? "Payment"}
                            {p.reference && (
                              <span className="ml-2 font-mono text-xs text-ink-muted">{p.reference}</span>
                            )}
                          </p>
                          <p className="text-xs text-ink-muted">
                            {dateTime(p.paid_at ?? p.created_at)} ·{" "}
                            {p.reported_by_client ? "Reported by the client" : "Recorded by the team"}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-sm font-semibold text-ink-primary">
                            {formatMoney(p.amount, p.currency_code)}
                          </span>
                          <StatusBadge
                            {...(p.status === "failed" ? TURNED_DOWN : statusOf(PAYMENT_STATUS, p.status))}
                          />
                          {p.status === "completed" && (
                            <Button
                              variant="ghost"
                              size="sm"
                              icon={DownloadSimple}
                              disabled={busy}
                              loading={actions.busy === `receipt_pdf_${p.id}`}
                              onClick={() =>
                                void actions.downloadPaymentReceipt(
                                  p,
                                  overview?.invoices.find((i) => i.id === p.invoice_id)?.invoice_number
                                )
                              }
                            >
                              Receipt
                            </Button>
                          )}
                          <OriginalButton receipt={paymentReceipt(p.id)} busy={busy} actions={actions} />
                        </div>
                      </div>
                      {p.status === "pending" && !closed && (
                        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-ui border border-warning-border bg-warning-bg p-3">
                          <p className="min-w-0 flex-1 text-sm text-warning-text">
                            Check this arrived in your M-Pesa, bank or till before confirming.
                          </p>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => actions.startReject(p)}
                            className="rounded-ui border border-surface-border bg-surface px-3 py-1.5 text-sm font-semibold text-danger-text transition-colors hover:bg-danger-bg disabled:opacity-60"
                          >
                            Turn down
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void actions.confirmPayment(p)}
                            className="inline-flex items-center gap-1.5 rounded-ui bg-primary px-3 py-1.5 text-sm font-semibold text-on-brand transition-opacity hover:opacity-90 disabled:opacity-60"
                          >
                            <Check size={14} weight="bold" aria-hidden="true" /> It arrived, confirm
                          </button>
                        </div>
                      )}
                      {p.status === "failed" && p.rejected_reason && (
                        <p className="mt-1 text-xs text-danger-text">Turned down: {p.rejected_reason}</p>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {refunds.length > 0 && (
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                  {refunds.some((r) => r.kind === "kept") ? "Paid back or kept" : "Paid back"}
                </h3>
                <ul className="mt-2 divide-y divide-surface-border">
                  {refunds.map((r) => {
                    const isKept = r.kind === "kept";
                    return (
                      <li key={r.id} className="py-3" data-refund-id={r.id} data-refund-kind={r.kind ?? "paid"}>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-ink-primary">
                              {isKept ? "Not refunded" : (PAYMENT_METHOD_LABEL[r.method ?? ""] ?? "Refund")}
                              {r.reference && (
                                <span className="ml-2 font-mono text-xs text-ink-muted">{r.reference}</span>
                              )}
                            </p>
                            <p className="text-xs text-ink-muted">
                              {dateTime(r.paid_at)}
                              {r.recorded_by_name
                                ? ` · ${isKept ? "Decided" : "Recorded"} by ${r.recorded_by_name}`
                                : ""}
                            </p>
                          </div>
                          <div className="flex items-center gap-3">
                            <span
                              className={`text-sm font-semibold ${r.status === "void" ? "text-ink-subtle line-through" : "text-ink-primary"}`}
                            >
                              {isKept ? "" : "−"}
                              {formatMoney(r.amount, r.currency_code)}
                            </span>
                            <StatusBadge {...(r.status === "void" ? UNDONE : isKept ? KEPT : PAID_BACK)} />
                          </div>
                        </div>
                        {r.reason && <p className="mt-1 text-xs text-ink-muted">Why: {r.reason}</p>}
                        {r.status === "void" && r.void_reason && (
                          <p className="mt-1 text-xs text-ink-muted">Undone: {r.void_reason}</p>
                        )}
                        {r.status === "completed" && actions.canRefund && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => actions.startUndoRefund(r)}
                            className="mt-1 text-xs font-semibold text-ink-muted underline-offset-2 transition-colors hover:text-danger-text hover:underline disabled:opacity-60"
                          >
                            {isKept ? "Undo (owe it back again)" : "Undo this refund"}
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </div>
        )}
      </PortalCard>
    </div>
  );
}
