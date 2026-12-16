// src/components/financials/payments/PaymentsTable.tsx
"use client";

import { useRouter } from "next/navigation";
import {
  Receipt,
  CreditCard,
  DeviceMobile as Smartphone,
  Bank,
  PaypalLogo,
  Money as Banknote,
  Upload,
  FileText,
  ArrowCounterClockwise as RotateCcw,
  ArrowSquareOut as ExternalLink,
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
import PaymentStatusPill from "./PaymentStatusPill";
import type { Payment, PaymentMethod, PaymentStatus } from "@/lib/types";

interface PaymentsTableProps {
  data: Payment[];
  onExportCsv?: (id: number) => void;
  onDownloadPdf?: (id: number) => void;
  onIssueRefund?: (id: number) => void;
  onConfirmPayment?: (id: number) => void;
  confirmingPaymentId?: number | null;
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
  airtel_money: { bg: "bg-pink-500/10", text: "text-pink-600 dark:text-pink-400" },
  card: { bg: "bg-indigo-500/10", text: "text-indigo-600 dark:text-indigo-400" },
  paypal: { bg: "bg-sky-500/10", text: "text-sky-600 dark:text-sky-400" },
  bank: { bg: "bg-violet-500/10", text: "text-violet-600 dark:text-violet-400" },
  manual: { bg: "bg-[var(--color-surface-hover)]", text: "text-[var(--color-ink-muted)]" },
};

/** Method — colored icon + text, no pill chrome (matches Fleet/Clients/Bookings statuses). */
function MethodLabel({ method }: { method: PaymentMethod }) {
  const MethodIcon = methodIcons[method] || Receipt;
  const style = methodStyles[method] || methodStyles.manual;

  return (
    <span
      className={`inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide ${style.text}`}
    >
      <MethodIcon size={12} weight="bold" aria-hidden="true" />
      {method}
    </span>
  );
}

/* ──────────────────────────────────────────────────────────────────────
   Status dot (mobile card header) — dot, not a pill
────────────────────────────────────────────────────────────────────── */

const getStatusDotColor = (status: PaymentStatus) => {
  switch (status) {
    case "completed": return "bg-[var(--color-success)]";
    case "failed": return "bg-[var(--color-danger)]";
    case "pending": return "bg-[var(--color-warning)]";
    case "void": return "bg-[var(--color-ink-subtle)]";
    default: return "bg-[var(--color-ink-subtle)]";
  }
};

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
  onExportCsv,
  onDownloadPdf,
  onIssueRefund,
  onConfirmPayment,
  confirmingPaymentId,
}: PaymentsTableProps) {
  const router = useRouter();

  const getPaymentActions = (payment: Payment): RowAction<Payment>[] => {
    const actions: RowAction<Payment>[] = [];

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

    if (onExportCsv) {
      actions.push({
        label: "Export CSV",
        icon: Upload,
        variant: "default",
        onClick: () => onExportCsv(payment.id),
      });
    }

    if (onDownloadPdf) {
      actions.push({
        label: "Download Receipt",
        icon: Download,
        variant: "default",
        onClick: () => onDownloadPdf(payment.id),
      });
    }

    if (onIssueRefund) {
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
        <div className="bg-[var(--color-surface)] first:rounded-t-2xl last:rounded-b-2xl">
          {data.map((item, index) => {
            const invoiceRef = (item as any).invoice?.invoice_number || (item as any).invoice_number || `Invoice #${item.invoice_id || "N/A"}`;
            const clientName = (item as any).client?.full_name || (item as any).client_name || "Unknown Client";
            const date = item.paid_at ? new Date(item.paid_at) : new Date(item.created_at);
            const dotColor = getStatusDotColor(item.status);

            return (
              <div
                key={item.id}
                className="relative flex flex-col w-full py-3.5 px-3 transition-colors cursor-pointer select-none hover:bg-[var(--color-surface-hover)]/40"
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
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[var(--color-primary)]/20 to-[var(--color-primary)]/5 border border-[var(--color-primary)]/20 flex items-center justify-center shadow-sm">
                        <Receipt size={16} className="text-[var(--color-primary)]" aria-hidden="true" />
                      </div>
                      <div className="absolute -top-0.5 -right-0.5">
                        <div className={`w-3 h-3 rounded-full ${dotColor} ring-2 ring-[var(--color-surface)] shadow-sm`} />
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
                        <span className="text-[10px] text-[var(--color-ink-muted)] truncate">
                          {clientName}
                        </span>
                      </div>
                    </div>
                  </div>

                  <ChevronRight size={16} className="text-[var(--color-ink-subtle)] flex-shrink-0 ml-1" aria-hidden="true" />
                </div>

                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="min-w-0">
                    <p className="text-[9px] font-semibold text-[var(--color-ink-subtle)] uppercase tracking-wider mb-0.5">
                      {item.status === "pending" ? "Amount Reported" : "Amount Received"}
                    </p>
                    <p className="text-lg font-extrabold text-[var(--color-ink)] leading-none tabular-nums tracking-tight">
                      {item.currency_code || "KES"} {Number(item.amount).toLocaleString()}
                    </p>
                  </div>

                  <div className="flex flex-col items-end gap-1.5">
                    <MethodLabel method={item.method} />
                    {item.reference && (
                      <span className="text-[9px] text-[var(--color-ink-muted)] font-mono truncate max-w-[120px]">
                        {item.reference}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-1.5">
                    <CalendarDays size={11} className="text-[var(--color-ink-subtle)]" aria-hidden="true" />
                    <span className="text-[10px] font-medium text-[var(--color-ink-muted)]">
                      {formatDateShort(date)}
                    </span>
                  </div>

                  <PaymentStatusPill status={item.status} />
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
          columns={[
            /* 1. Invoice Ref — flex — invoice number only */
            {
              header: "Invoice Ref",
              accessorKey: "invoice_number",
              meta: { flex: true, minWidth: 180 } as ColumnMeta,
              cell: ({ row }) => {
                const payment = row.original;
                const invoiceRef = (payment as any).invoice?.invoice_number || (payment as any).invoice_number || `Invoice #${payment.invoice_id || "N/A"}`;
                const bookingId = payment.booking_id || (payment as any).invoice?.booking_id;

                return (
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-full bg-[var(--color-surface-hover)] border border-[var(--color-surface-border)] flex items-center justify-center flex-shrink-0">
                      <FileText size={16} className="text-[var(--color-ink-subtle)]" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      {bookingId ? (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            router.push(`/dashboard/bookings/${bookingId}`);
                          }}
                          className="group flex items-center gap-1.5 text-sm font-bold text-[var(--color-ink)] hover:text-[var(--color-primary)] transition-all text-left"
                          title="View Booking Profile"
                        >
                          {invoiceRef}
                          <ExternalLink size={12} className="opacity-0 group-hover:opacity-100 transition-opacity" aria-hidden="true" />
                        </button>
                      ) : (
                        <span className="text-sm font-bold text-[var(--color-ink)]">{invoiceRef}</span>
                      )}
                    </div>
                  </div>
                );
              },
            },
            /* 2. Client / Renter — 200px */
            {
              header: "Client / Renter",
              accessorKey: "client_name",
              meta: { width: 200 } as ColumnMeta,
              cell: ({ row }) => {
                const payment = row.original;
                const clientName = (payment as any).client?.full_name || (payment as any).client_name || "Unknown Client";
                const clientId = (payment as any).client?.id || (payment as any).client_id;

                return clientId ? (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      router.push(`/dashboard/clients/${clientId}`);
                    }}
                    className="group flex items-center gap-1.5 text-sm font-semibold text-[var(--color-ink)] hover:text-[var(--color-primary)] transition-all text-left"
                    title="View Client Profile"
                  >
                    <span className="truncate">{clientName}</span>
                    <ExternalLink size={12} className="opacity-0 group-hover:opacity-100 transition-opacity" aria-hidden="true" />
                  </button>
                ) : (
                  <span className="text-sm text-[var(--color-ink-muted)] italic">{clientName}</span>
                );
              },
            },
            /* 3. Invoice Total — 150px — right-aligned */
            {
              header: "Invoice Total",
              accessorKey: "amount",
              meta: { width: 150 } as ColumnMeta,
              cell: ({ row }) => (
                <div className="flex justify-end">
                  <span className="text-sm font-bold text-[var(--color-ink)] tabular-nums whitespace-nowrap">
                    {row.original.currency_code || "KES"} {Number(row.original.amount).toLocaleString()}
                  </span>
                </div>
              ),
            },
            /* 4. Paid By — 130px — icon + text (no pill) */
            {
              header: "Paid By",
              accessorKey: "method",
              meta: { width: 130 } as ColumnMeta,
              cell: ({ row }) => <MethodLabel method={row.original.method} />,
            },
            /* 5. Payment Ref — 180px — payment reference */
            {
              header: "Payment Ref",
              accessorKey: "reference",
              meta: { width: 180 } as ColumnMeta,
              cell: ({ row }) => {
                const ref = row.original.reference;
                return ref ? (
                  <span className="text-[13px] font-mono text-[var(--color-ink)] truncate">
                    {ref}
                  </span>
                ) : (
                  <span className="text-[13px] text-[var(--color-ink-subtle)]">—</span>
                );
              },
            },
            /* 6. Payment Status — 160px — PaymentStatusPill */
            {
              header: "Payment Status",
              accessorKey: "status",
              meta: { width: 160 } as ColumnMeta,
              cell: ({ row }) => <PaymentStatusPill status={row.original.status} />,
            },
            /* 7. Date Received — 120px — last */
            {
              header: "Date Received",
              accessorKey: "paid_at",
              meta: { width: 120 } as ColumnMeta,
              cell: ({ row }) => {
                const payment = row.original;
                const date = payment.paid_at ? new Date(payment.paid_at) : new Date(payment.created_at);
                return (
                  <span className="text-[13px] text-[var(--color-ink-muted)] whitespace-nowrap">
                    {formatDate(date)}
                  </span>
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
