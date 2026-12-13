// src/components/financials/payments/PaymentsTable.tsx
"use client";

import { useRouter } from "next/navigation";
import { Receipt, CreditCard, Money as Banknote, Upload, FileText, ArrowCounterClockwise as RotateCcw, ArrowSquareOut as ExternalLink, Download, CalendarDots as CalendarDays, User, CaretRight as ChevronRight, CheckCircle as CheckCircle2, Car, User as UserRound } from "@phosphor-icons/react/ssr";
import DataTable, { RowAction } from "@/components/ui/DataTable";
import CardGrid from "@/components/ui/CardGrid";
import type { Payment, PaymentMethod, PaymentStatus } from "@/lib/types";

interface PaymentsTableProps {
  data: Payment[];
  onExportCsv?: (id: number) => void;
  onDownloadPdf?: (id: number) => void;
  onIssueRefund?: (id: number) => void;
  onConfirmPayment?: (id: number) => void;
  confirmingPaymentId?: number | null;
}

const getMethodIcon = (method: PaymentMethod) => {
  switch (method) {
    case "mpesa": return CreditCard;
    case "manual": return Banknote;
    default: return Receipt;
  }
};

const getMethodStyle = (method: PaymentMethod) => {
  if (method === "mpesa") return { bg: "bg-[var(--color-success-bg)]", text: "text-[var(--color-success-text)]" };
  return { bg: "bg-[var(--color-surface-hover)]", text: "text-[var(--color-ink-muted)]" };
};

const getStatusStyle = (status: PaymentStatus) => {
  switch (status) {
    case "completed": return { bg: "bg-[var(--color-success-bg)]", text: "text-[var(--color-success-text)]" };
    case "failed": return { bg: "bg-[var(--color-danger-bg)]", text: "text-[var(--color-danger-text)]" };
    case "pending": return { bg: "bg-[var(--color-warning-bg)]", text: "text-[var(--color-warning-text)]" };
    case "void": return { bg: "bg-[var(--color-surface-hover)]", text: "text-[var(--color-ink-muted)]" };
    default: return { bg: "bg-[var(--color-surface-hover)]", text: "text-[var(--color-ink-muted)]" };
  }
};

const getStatusDotColor = (status: PaymentStatus) => {
  switch (status) {
    case "completed": return "bg-[var(--color-success)]";
    case "failed": return "bg-[var(--color-danger)]";
    case "pending": return "bg-[var(--color-warning)]";
    case "void": return "bg-[var(--color-ink-subtle)]";
    default: return "bg-[var(--color-ink-subtle)]";
  }
};

const statusLabels: Record<PaymentStatus, string> = {
  completed: "Completed",
  failed: "Failed",
  pending: "Awaiting confirmation",
  void: "Void",
};

const formatDate = (date: Date) => {
  return `${String(date.getDate()).padStart(2, "0")}/${String(date.getMonth() + 1).padStart(2, "0")}/${String(date.getFullYear()).slice(-2)}`;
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
            const methodStyle = getMethodStyle(item.method);
            const MethodIcon = getMethodIcon(item.method);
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
                {/* Premium fade border - 80% width, very thin, fades at sides */}
                {index !== data.length - 1 && (
                  <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[80%] h-px bg-gradient-to-r from-transparent via-[var(--color-surface-border)] to-transparent" />
                )}

                {/* Header Section */}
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

                {/* Body Section */}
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
                    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[9px] font-bold uppercase tracking-wide ${methodStyle.bg} ${methodStyle.text} shadow-sm`}>
                      <MethodIcon size={10} className="flex-shrink-0 opacity-90" aria-hidden="true" />
                      {item.method}
                    </span>
                    {item.reference && (
                      <span className="text-[9px] text-[var(--color-ink-muted)] font-mono truncate max-w-[120px]">
                        {item.reference}
                      </span>
                    )}
                  </div>
                </div>

                {/* Date & Status Row */}
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-1.5">
                    <CalendarDays size={11} className="text-[var(--color-ink-subtle)]" aria-hidden="true" />
                    <span className="text-[10px] font-medium text-[var(--color-ink-muted)]">
                      {formatDate(date)}
                    </span>
                  </div>

                  <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[9px] font-bold uppercase tracking-wide shadow-sm ${
                    item.status === 'completed' ? 'bg-[var(--color-success-bg)] text-[var(--color-success-text)]' :
                    item.status === 'failed' ? 'bg-[var(--color-danger-bg)] text-[var(--color-danger-text)]' :
                    item.status === 'pending' ? 'bg-[var(--color-warning-bg)] text-[var(--color-warning-text)]' :
                    'bg-[var(--color-surface-hover)] text-[var(--color-ink-muted)]'
                  }`}>
                    {statusLabels[item.status] || item.status}
                  </span>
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
            {
              header: "Invoice Ref",
              accessorKey: "invoice_number",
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
                          className="group flex items-center gap-1.5 text-sm font-bold text-[var(--color-ink)] hover:text-[var(--color-ink)] hover:underline transition-all text-left"
                          title="View Booking Profile"
                        >
                          {invoiceRef}
                          <ExternalLink size={12} className="opacity-0 group-hover:opacity-100 transition-opacity" aria-hidden="true" />
                        </button>
                      ) : (
                        <span className="text-sm font-bold text-[var(--color-ink)]">{invoiceRef}</span>
                      )}
                      
                      {payment.reference && (
                        <p className="text-[11px] text-[var(--color-ink-muted)] truncate font-mono mt-0.5">
                          Ref: {payment.reference}
                        </p>
                      )}
                    </div>
                  </div>
                );
              },
            },
            {
              header: "Payment Method",
              accessorKey: "method",
              cell: ({ row }) => {
                const payment = row.original;
                const methodStyle = getMethodStyle(payment.method);
                const MethodIcon = getMethodIcon(payment.method);
                
                return (
                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase ${methodStyle.bg} ${methodStyle.text}`}>
                    <MethodIcon size={14} aria-hidden="true" />
                    {payment.method}
                  </span>
                );
              },
            },
            {
              header: "Amount",
              accessorKey: "amount",
              cell: ({ row }) => (
                <span className="text-sm font-bold text-[var(--color-ink)] tabular-nums">
                  {row.original.currency_code || "KES"} {Number(row.original.amount).toLocaleString()}
                </span>
              ),
            },
            {
              header: "Client",
              accessorKey: "client_name",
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
                    className="group flex items-center gap-1.5 text-sm font-semibold text-[var(--color-ink)] hover:text-[var(--color-ink)] hover:underline transition-all text-left"
                    title="View Client Profile"
                  >
                    {clientName}
                    <ExternalLink size={12} className="opacity-0 group-hover:opacity-100 transition-opacity" aria-hidden="true" />
                  </button>
                ) : (
                  <span className="text-sm text-[var(--color-ink-muted)] italic">{clientName}</span>
                );
              },
            },
            {
              header: "Payment Status",
              accessorKey: "status",
              cell: ({ row }) => {
                const payment = row.original;
                const statusStyle = getStatusStyle(payment.status);
                
                return (
                  <span className={`px-2 py-1 rounded-full text-[10px] font-bold uppercase ${statusStyle.bg} ${statusStyle.text}`}>
                    {statusLabels[payment.status] || payment.status}
                  </span>
                );
              },
            },
            {
              header: "Date",
              accessorKey: "paid_at",
              cell: ({ row }) => {
                const payment = row.original;
                const date = payment.paid_at ? new Date(payment.paid_at) : new Date(payment.created_at);
                return (
                  <span className="text-sm text-[var(--color-ink-muted)]">
                    {formatDate(date)}
                  </span>
                );
              },
            },
          ]}
          rowActions={getPaymentActions}
          getRowId={(payment) => payment.id}
          loading={false}
          emptyMessage="No payments found"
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
