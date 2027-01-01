// src/components/financials/payments/PaymentsTable.tsx
"use client";

import { useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Receipt,
  CreditCard,
  DeviceMobile as Smartphone,
  Bank,
  PaypalLogo,
  Money as Banknote,
  ArrowCounterClockwise as RotateCcw,
  Download,
  CalendarDots as CalendarDays,
  User,
  CaretRight as ChevronRight,
  CheckCircle as CheckCircle2,
  Car,
  User as UserRound,
} from "@phosphor-icons/react/ssr";
import type { Icon } from "@phosphor-icons/react";
import DataTable, { RowAction, ColumnMeta } from "@/components/ui/DataTable";
import CardGrid from "@/components/ui/CardGrid";
import StatusBadge from "@/components/ui/StatusBadge";
import { statusOf, AVATAR_TONE } from "@/lib/status";
import type { PaymentMethod } from "@/lib/types";
import { isPaidBack, PAYMENT_ROW_STATUS, type PaymentRow } from "@/lib/payments/rows";
import TableLink from "@/components/ui/TableLink";
import { COL, flexCol } from "@/components/ui/tableColumns";

interface PaymentsTableProps {
  /** Payments, and refunds paid back (isPaidBack): see lib/payments/rows.ts. */
  data: PaymentRow[];
  onDownloadPdf?: (id: number) => void;
  onIssueRefund?: (id: number) => void;
  onConfirmPayment?: (id: number) => void;
  confirmingPaymentId?: number | null;
  /** A payment to highlight and scroll to (from a link). */
  highlightId?: number | null;
}

/* ──────────────────────────────────────────────────────────────────────
   Payment method — icon + color per method (attribute pill, not status)
────────────────────────────────────────────────────────────────────── */

const methodIcons: Record<PaymentMethod, Icon> = {
  mpesa: Smartphone,
  airtel_money: Smartphone,
  card: CreditCard,
  paypal: PaypalLogo,
  bank: Bank,
  manual: Banknote,
};

const methodStyles: Record<PaymentMethod, { bg: string; text: string }> = {
  mpesa: { bg: "bg-[var(--color-success-bg)]", text: "text-[var(--color-success-text)]" },
  airtel_money: { bg: "bg-[var(--color-danger-bg)]", text: "text-[var(--color-danger-text)]" },
  card: { bg: "bg-[var(--color-info-bg)]", text: "text-[var(--color-info-text)]" },
  paypal: { bg: "bg-[var(--color-info-bg)]", text: "text-[var(--color-info-text)]" },
  bank: { bg: "bg-[var(--color-primary)]/10", text: "text-[var(--color-primary)]" },
  manual: { bg: "bg-[var(--color-surface-hover)]", text: "text-[var(--color-ink-muted)]" },
};

/** How each method is written in the table. */
const METHOD_LABEL: Record<PaymentMethod, string> = {
  mpesa: "M-Pesa",
  airtel_money: "Airtel Money",
  card: "Card",
  paypal: "PayPal",
  bank: "Bank",
  manual: "Cash",
};

/** Method — colored icon + text, no pill chrome (matches Fleet/Clients/Bookings statuses). */
function MethodLabel({ method }: { method: PaymentMethod }) {
  const MethodIcon = methodIcons[method] || Receipt;
  const style = methodStyles[method] || methodStyles.manual;

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide ${style.text}`}>
      <MethodIcon size={12} weight="bold" aria-hidden="true" />
      {METHOD_LABEL[method] ?? method}
    </span>
  );
}

/* ──────────────────────────────────────────────────────────────────────
   Status dot (mobile card header) — dot, not a pill
────────────────────────────────────────────────────────────────────── */

/** dd/mm/yy — kept for the mobile card */
const formatDateShort = (date: Date) => {
  return `${String(date.getDate()).padStart(2, "0")}/${String(date.getMonth() + 1).padStart(2, "0")}/${String(date.getFullYear()).slice(-2)}`;
};

/** Date — 13 Mar 2026 (en-GB day-first — matches the rest of the app) */
const formatDate = (date: Date | string | null | undefined) => {
  if (!date) return "—";
  const d = typeof date === "string" ? new Date(date) : date;
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
};

export default function PaymentsTable({
  data,
  onDownloadPdf,
  onIssueRefund,
  onConfirmPayment,
  confirmingPaymentId,
  highlightId = null,
}: PaymentsTableProps) {
  const router = useRouter();
  // The phone list is hand-built, so it marks and scrolls to a linked payment itself.
  const scrollIntoViewOnce = useCallback((el: HTMLDivElement | null) => {
    el?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, []);

  const getPaymentActions = (payment: PaymentRow): RowAction<PaymentRow>[] => {
    const actions: RowAction<PaymentRow>[] = [];

    if (payment.booking_id) {
      actions.push({
        label: "View Booking",
        icon: Car,
        onClick: () => router.push(`/dashboard/bookings/${payment.booking_id}`),
      });
    }

    if (payment.client_id) {
      actions.push({
        label: "View Client",
        icon: UserRound,
        onClick: () => router.push(`/dashboard/clients/${payment.client_id}`),
      });
    }

    if (payment.status === "pending" && onConfirmPayment) {
      actions.push({
        label: confirmingPaymentId === payment.id ? "Confirming..." : "Confirm Payment",
        icon: CheckCircle2,
        variant: "primary",
        disabled: confirmingPaymentId !== null,
        onClick: () => onConfirmPayment(payment.id),
      });
    }

    // Only money that arrived has a receipt.
    if (onDownloadPdf && payment.status === "completed") {
      actions.push({
        label: "Download Receipt",
        icon: Download,
        variant: "default",
        onClick: () => onDownloadPdf(payment.id),
      });
    }

    // Money goes back from the booking it paid for, so only a received payment on a booking can be refunded.
    if (onIssueRefund && payment.status === "completed" && payment.booking_id) {
      actions.push({
        label: "Issue Refund",
        icon: RotateCcw,
        variant: "danger",
        separator: true,
        onClick: () => onIssueRefund(payment.id),
      });
    }

    return actions;
  };

  return (
    <div className="w-full">
      {/* ✅ MOBILE: Seamless Edge-to-Edge Pattern */}
      <div className="block md:hidden pb-4">
        <div className="bg-[var(--color-surface)] first:rounded-t-ui last:rounded-b-ui">
          {data.map((item, index) => {
            const invoiceRef = isPaidBack(item)
              ? `Refund · Booking #${item.booking_number || item.booking_id || "N/A"}`
              : (item as any).invoice?.invoice_number ||
              (item as any).invoice_number ||
              `Invoice #${item.invoice_id || "N/A"}`;
            const clientName = (item as any).client?.full_name || (item as any).client_name || "Unknown Client";
            const date = item.paid_at ? new Date(item.paid_at) : new Date(item.created_at);
            // The avatar takes the payment status colour, the same as its Status pill.
            const status = statusOf(PAYMENT_ROW_STATUS, item.status);
            const highlighted = highlightId != null && String(item.id) === String(highlightId);

            return (
              <div
                key={item.id}
                data-highlighted={highlighted || undefined}
                aria-current={highlighted || undefined}
                ref={highlighted ? scrollIntoViewOnce : undefined}
                className={`relative flex flex-col w-full py-3.5 px-3 transition-colors cursor-pointer select-none hover:bg-[var(--color-surface-hover)]/40 ${
                  highlighted ? "bg-primary-subtle/60 shadow-[inset_3px_0_0_var(--color-primary)]" : ""
                }`}
                onClick={() => {
                  const trigger = document.querySelector(
                    `[data-card-actions="${item.id}"] button`
                  ) as HTMLButtonElement | null;
                  trigger?.click();
                }}
              >
                {index !== data.length - 1 && (
                  <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[80%] h-px bg-gradient-to-r from-transparent via-[var(--color-surface-border)] to-transparent" />
                )}

                <div className="flex items-center justify-between w-full mb-3">
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div className="relative flex-shrink-0">
                      <div
                        className={`w-10 h-10 rounded-ui border flex items-center justify-center ${AVATAR_TONE[status.tone]}`}
                        title={status.label}
                      >
                        <Receipt size={16} aria-hidden="true" />
                      </div>
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm font-bold text-[var(--color-ink)] truncate tracking-tight">
                          {invoiceRef}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 mt-0.5">
                        <User size={10} className="text-[var(--color-ink-subtle)] flex-shrink-0" aria-hidden="true" />
                        <span className="text-2xs text-[var(--color-ink-muted)] truncate">{clientName}</span>
                      </div>
                    </div>
                  </div>

                  <ChevronRight
                    size={16}
                    className="text-[var(--color-ink-subtle)] flex-shrink-0 ml-1"
                    aria-hidden="true"
                  />
                </div>

                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="min-w-0">
                    <p className="text-3xs font-semibold text-[var(--color-ink-subtle)] uppercase tracking-wider mb-0.5">
                      {isPaidBack(item) ? "Amount Paid Back" : item.status === "pending" ? "Amount Reported" : "Amount Received"}
                    </p>
                    <p className="text-lg font-extrabold text-[var(--color-ink)] leading-none tabular-nums tracking-tight">
                      {isPaidBack(item) ? "− " : ""}{item.currency_code || "KES"} {Number(item.amount).toLocaleString()}
                    </p>
                  </div>

                  <div className="flex flex-col items-end gap-1.5">
                    <MethodLabel method={item.method} />
                    {item.reference && (
                      <span className="text-3xs text-[var(--color-ink-muted)] font-mono truncate max-w-[120px]">
                        {item.reference}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-1.5">
                    <CalendarDays size={11} className="text-[var(--color-ink-subtle)]" aria-hidden="true" />
                    <span className="text-2xs font-medium text-[var(--color-ink-muted)]">{formatDateShort(date)}</span>
                  </div>

                  <StatusBadge {...statusOf(PAYMENT_ROW_STATUS, item.status)} />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="hidden">
        <CardGrid
          data={data}
          getCardId={(payment) => payment.id}
          compact
          onCardClick={(payment) => {
            const trigger = document.querySelector(
              `[data-card-actions="${payment.id}"] button`
            ) as HTMLButtonElement | null;
            trigger?.click();
          }}
          cardClassName="!p-0"
          containerClassName="!p-0"
          renderCardHeader={() => null}
          renderCardBody={() => null}
          rowActions={getPaymentActions}
        />
      </div>

      {/* ✅ DESKTOP: Reusable DataTable */}
      <div className="hidden md:block">
        <DataTable
          data={data}
          highlightRowId={highlightId}
          columns={[
            /* 1. Payment — leads the row: amount, how it came in and its code */
            {
              header: "Payment",
              accessorKey: "amount",
              meta: { width: 270 } as ColumnMeta,
              cell: ({ row }) => {
                const payment = row.original;
                const status = statusOf(PAYMENT_ROW_STATUS, payment.status);
                const MethodIcon = methodIcons[payment.method] || Receipt;
                return (
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-full border flex items-center justify-center flex-shrink-0 ${AVATAR_TONE[status.tone]}`}
                      title={status.label}
                    >
                      <MethodIcon size={16} aria-hidden="true" />
                    </div>
                    <div className="flex min-w-0 flex-col">
                      <span className="truncate text-sm font-bold text-ink-primary tabular-nums">
                        {isPaidBack(payment) ? "− " : ""}{payment.currency_code || "KES"} {Number(payment.amount).toLocaleString()}
                      </span>
                      <span className="flex min-w-0 items-center gap-1.5 text-xs">
                        <span className={`shrink-0 font-semibold ${(methodStyles[payment.method] || methodStyles.manual).text}`}>
                          {METHOD_LABEL[payment.method] ?? payment.method}
                        </span>
                        <span className="truncate font-mono text-ink-muted">
                          {payment.reference ? `· ${payment.reference}` : "· No reference"}
                        </span>
                      </span>
                    </div>
                  </div>
                );
              },
            },
            /* 2. Status — next to the amount: what still needs confirming */
            {
              header: "Status",
              accessorKey: "status",
              meta: COL.status,
              cell: ({ row }) => <StatusBadge {...statusOf(PAYMENT_ROW_STATUS, row.original.status)} />,
            },
            /* 3. Client — stretches: name, invoice and booking underneath */
            {
              header: "Client",
              accessorKey: "client_name",
              meta: flexCol(240),
              cell: ({ row }) => {
                const payment = row.original;
                const clientName =
                  (payment as any).client?.full_name || (payment as any).client_name || "Unknown Client";
                const clientId = (payment as any).client?.id || (payment as any).client_id;
                const invoiceRef = isPaidBack(payment)
                  ? "Refund"
                  : (payment as any).invoice?.invoice_number ||
                  payment.invoice_number ||
                  `Invoice #${payment.invoice_id || "N/A"}`;
                const bookingId = payment.booking_id || (payment as any).invoice?.booking_id;
                const bookingNumber = (payment as any).booking_number || (payment as any).invoice?.booking_number;
                return (
                  <div className="flex min-w-0 flex-col">
                    {clientId ? (
                      <TableLink href={`/dashboard/clients/${clientId}`}>{clientName}</TableLink>
                    ) : (
                      <span className="truncate text-sm text-[var(--color-ink-muted)] italic">{clientName}</span>
                    )}
                    <span className="flex min-w-0 items-center gap-1 text-xs text-ink-muted">
                      {bookingId ? (
                        <TableLink variant="contact" href={`/dashboard/bookings/${bookingId}`} className="font-mono text-xs">
                          {invoiceRef}
                        </TableLink>
                      ) : (
                        <span className="truncate font-mono">{invoiceRef}</span>
                      )}
                      {bookingId && (
                        <span className="shrink-0">· Booking #{bookingNumber || bookingId}</span>
                      )}
                    </span>
                  </div>
                );
              },
            },
            /* 4. Received */
            {
              header: "Date",
              accessorKey: "paid_at",
              meta: COL.date,
              cell: ({ row }) => {
                const payment = row.original;
                const date = payment.paid_at ? new Date(payment.paid_at) : new Date(payment.created_at);
                return (
                  <span className="text-sm text-[var(--color-ink-muted)] whitespace-nowrap">{formatDate(date)}</span>
                );
              },
            },
          ]}
          rowActions={getPaymentActions}
          getRowId={(payment) => payment.id}
          loading={false}
          currentPage={1}
          totalPages={1}
          totalItems={data.length}
          pageSize={7}
          onPageChange={() => {}}
          viewMode="desktop"
        />
      </div>
    </div>
  );
}
