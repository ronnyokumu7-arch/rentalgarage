"use client";

import { APP_MESSAGES } from "@/lib/app-messages";
import { useState } from "react";
import { Upload, Calendar, Funnel, CreditCard } from "@phosphor-icons/react/ssr";
import PrimaryActionButton from "@/components/ui/PrimaryActionButton";
import EmptyState from "@/components/ui/EmptyState";
import axios from "axios";
import toast from "@/lib/notifications";
import ListToolbar, { ToolbarMetric } from "@/components/ui/ListToolbar";
import FilterDropdown from "@/components/ui/FilterDropdown";
import MobilePageToolbar from "@/components/ui/MobilePageToolbar";
import { usePayments } from "@/hooks/financials/usePayments";
import { useFocusFromUrl } from "@/hooks/useFocusFromUrl";
import PaymentsTable from "./payments/PaymentsTable";
import type { PaymentStatus } from "@/lib/types";
import { paymentsApi } from "@/lib/api/payments";
import { saveBlob } from "@/lib/download-blob";
import { confirmAction } from "@/lib/utils/confirmAction";
import Pagination from "@/components/ui/Pagination";

type DateRange =
  | "all"
  | "today"
  | "yesterday"
  | "this_week"
  | "this_month"
  | "last_month"
  | "last_3_months"
  | "last_6_months"
  | "last_year";

const DATE_OPTIONS: { label: string; value: string }[] = [
  { label: "Today", value: "today" },
  { label: "Yesterday", value: "yesterday" },
  { label: "This Week", value: "this_week" },
  { label: "This Month", value: "this_month" },
  { label: "Last Month", value: "last_month" },
  { label: "Last 3 Months", value: "last_3_months" },
  { label: "Last 6 Months", value: "last_6_months" },
  { label: "Last Year", value: "last_year" },
];

export default function PaymentsTab() {
  const {
    filteredPayments,
    statusCounts,
    paginatedPayments,
    loading,
    search,
    setSearch,
    methodFilter,
    setMethodFilter,
    statusFilter,
    setStatusFilter,
    dateFilter,
    setDateFilter,
    currentPage,
    setCurrentPage,
    totalPages,
    totalItems,
  } = usePayments();

  // A payment a Recent Activity card points at (?payment=ID): highlighted below.
  const focusId = useFocusFromUrl({
    param: "payment",
    items: filteredPayments,
    loading,
    pageSize: 10,
    setCurrentPage,
    filtersKey: `${search}|${methodFilter}|${statusFilter}|${dateFilter}`,
  });

  const [confirmingPaymentId, setConfirmingPaymentId] = useState<number | null>(null);

  const hasActiveFilter = statusFilter !== "all" || dateFilter !== "all" || methodFilter !== "all";

  const statusOptions = [
    {
      label: "Completed",
      value: "completed",
      count: statusCounts.completed ?? 0,
    },
    {
      label: "Pending",
      value: "pending",
      count: statusCounts.pending ?? 0,
    },
    {
      label: "Failed",
      value: "failed",
      count: statusCounts.failed ?? 0,
    },
  ];

  const clearAllFilters = () => {
    setStatusFilter("all");
    setDateFilter("all");
    setMethodFilter("all");
  };

  /** Receipt PDF for one received payment. */
  const handleDownloadReceipt = async (id: number) => {
    const payment = filteredPayments.find((item) => item.id === id);
    const loadingToastId = toast.loading("Making the receipt...");
    try {
      const blob = await paymentsApi.downloadReceipt(id);
      saveBlob(blob, `Receipt_${payment?.invoice_number ?? "payment"}_${id}.pdf`);
      toast.dismiss(loadingToastId);
      toast.success("Receipt downloaded");
    } catch {
      toast.dismiss(loadingToastId);
      toast.error("We couldn't make the receipt. Please try again.");
    }
  };

  const handleConfirmPayment = async (id: number) => {
    const payment = filteredPayments.find((item) => item.id === id);
    if (!payment || confirmingPaymentId !== null) return;

    const amount = `${payment.currency_code} ${Number(payment.amount).toLocaleString()}`;
    if (!(await confirmAction(`Confirm receipt of ${amount}? This will update the invoice balance.`))) return;

    setConfirmingPaymentId(id);
    try {
      await paymentsApi.confirm(id);
      toast.success(APP_MESSAGES.toastPaymentConfirmedAndInvoiceBalanceUpdated);
      window.dispatchEvent(new Event("payment:updated"));
      window.dispatchEvent(new Event("invoice:updated"));
    } catch (error) {
      if (
        axios.isAxiosError<{
          detail?: { message?: string } | string;
          message?: string;
        }>(error)
      ) {
        const detail = error.response?.data?.detail;
        const message = typeof detail === "object" ? detail?.message : detail;
        toast.error(message || error.response?.data?.message || APP_MESSAGES.toastFailedToConfirmPayment);
      } else {
        toast.error(error instanceof Error ? error.message : APP_MESSAGES.toastFailedToConfirmPayment);
      }
    } finally {
      setConfirmingPaymentId(null);
    }
  };

  const handleExportAllCsv = () => {
    if (filteredPayments.length === 0) return;

    const headers = ["ID", "Invoice ID", "Amount", "Currency", "Method", "Reference", "Status", "Date"];
    const rows = filteredPayments.map((p) => [
      p.id,
      p.invoice_id,
      p.amount,
      p.currency_code,
      p.method,
      p.reference || "N/A",
      p.status,
      new Date(p.paid_at || p.created_at).toLocaleDateString(),
    ]);

    const csvContent = [headers.join(","), ...rows.map((row) => row.map((cell) => `"${cell}"`).join(","))].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `payments_export_${new Date().toISOString().split("T")[0]}.csv`;
    link.click();
    window.URL.revokeObjectURL(url);
  };

  const metrics: ToolbarMetric[] = [
    { label: "Completed", value: statusOptions[0].count, tone: "success", filter: "completed" },
    { label: "Failed", value: statusOptions[2].count, tone: "danger", filter: "failed" },
  ];

  const filtering = !!search || hasActiveFilter;
  const paymentsEmpty = (
    <EmptyState
      icon={CreditCard}
      title={filtering ? "No payments match" : "No payments yet"}
      description={filtering ? "Try a different search or filters." : "Payments will appear here once recorded."}
      action={
        hasActiveFilter ? (
          <button
            type="button"
            onClick={clearAllFilters}
            className="h-9 px-3 rounded-ui border border-surface-border bg-surface text-sm font-medium text-ink-secondary cursor-pointer transition-[color,border-color] duration-200 hover:border-primary/40 hover:text-ink-primary"
          >
            Clear filters
          </button>
        ) : undefined
      }
    />
  );

  return (
    <>
      {/* ────────────────────────────────────────────────────────────
          MOBILE — Seamless edge-to-edge
      ──────────────────────────────────────────────────────────── */}
      <div className="md:hidden">
        <MobilePageToolbar
          search={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search ref or invoice ID..."
          filters={[
            {
              id: "payment-status-mobile",
              label: "Status",
              options: statusOptions,
              value: statusFilter === "all" ? null : statusFilter,
              onChange: (value) => setStatusFilter((value || "all") as PaymentStatus | "all"),
              icon: Funnel,
            },
            {
              id: "payment-date-mobile",
              label: "Date",
              options: DATE_OPTIONS,
              value: dateFilter === "all" ? null : dateFilter,
              onChange: (value) => setDateFilter((value || "all") as DateRange),
              icon: Calendar,
            },
          ]}
          primaryAction={
            <PrimaryActionButton
              onClick={handleExportAllCsv}
              icon={Upload}
              fullWidth
              disabled={filteredPayments.length === 0}
            >
              Export CSV
            </PrimaryActionButton>
          }
        />

        <div className="pb-4">
          {loading ? (
            <div className="p-12 text-center text-[var(--color-ink-muted)] flex items-center justify-center gap-2">
              <div className="w-5 h-5 rounded-full border-2 border-[var(--color-primary)] border-t-transparent animate-spin" />
              Loading payments...
            </div>
          ) : filteredPayments.length === 0 ? (
            paymentsEmpty
          ) : (
            <PaymentsTable
              data={filteredPayments}
              onExportCsv={() => {}}
              onDownloadPdf={handleDownloadReceipt}
              onIssueRefund={() => {}}
              onConfirmPayment={handleConfirmPayment}
              confirmingPaymentId={confirmingPaymentId}
              highlightId={focusId}
            />
          )}
        </div>
      </div>

      {/* ────────────────────────────────────────────────────────────
          DESKTOP — Uses shared ListToolbar
      ──────────────────────────────────────────────────────────── */}
      <div className="hidden md:block bg-[var(--color-surface)] rounded-ui border border-[var(--color-surface-border)] shadow-[var(--shadow-card)] overflow-hidden">
        <ListToolbar
          metrics={metrics}
          attention={{
            label: "To confirm",
            value: statusOptions[1].count,
            filter: "pending",
            tone: "warning",
          }}
          search={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search ref or invoice ID..."
          filterId="payment-status"
          filterLabel="Status"
          filterValue={statusFilter === "all" ? null : statusFilter}
          onFilterChange={(value) => setStatusFilter((value || "all") as PaymentStatus | "all")}
          filterOptions={statusOptions}
          extraActions={
            <FilterDropdown
              filterId="payment-date"
              label="Date"
              options={DATE_OPTIONS}
              value={dateFilter === "all" ? null : dateFilter}
              onChange={(value: string | null) => setDateFilter((value || "all") as DateRange)}
              icon={Calendar}
            />
          }
          action={
            <PrimaryActionButton
              onClick={handleExportAllCsv}
              icon={Upload}
              disabled={filteredPayments.length === 0}
              title="Export all to CSV"
            >
              Export CSV
            </PrimaryActionButton>
          }
        />

        {loading ? (
          <div className="p-12 text-center text-[var(--color-ink-muted)] flex items-center justify-center gap-2">
            <div className="w-5 h-5 rounded-full border-2 border-[var(--color-primary)] border-t-transparent animate-spin" />
            Loading payments...
          </div>
        ) : filteredPayments.length === 0 ? (
          paymentsEmpty
        ) : (
          <>
            <PaymentsTable
              data={paginatedPayments}
              onExportCsv={() => {}}
              onDownloadPdf={handleDownloadReceipt}
              onIssueRefund={() => {}}
              onConfirmPayment={handleConfirmPayment}
              confirmingPaymentId={confirmingPaymentId}
              highlightId={focusId}
            />

            {totalItems > 10 && (
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                totalItems={totalItems}
                pageSize={10}
                onPageChange={setCurrentPage}
                viewMode="desktop"
              />
            )}
          </>
        )}
      </div>
    </>
  );
}
