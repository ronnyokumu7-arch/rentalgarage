"use client";

import { APP_MESSAGES } from "@/lib/app-messages";
import { useState } from "react";
import { FileText, Upload, Calendar, Funnel } from "@phosphor-icons/react/ssr";
import axios from "axios";
import toast from "@/lib/notifications";
import ListToolbar, { ToolbarMetric } from "@/components/ui/ListToolbar";
import FilterDropdown from "@/components/ui/FilterDropdown";
import MobilePageToolbar from "@/components/ui/MobilePageToolbar";
import { usePayments } from "@/hooks/financials/usePayments";
import PaymentsTable from "./payments/PaymentsTable";
import type { PaymentStatus } from "@/lib/types";
import { paymentsApi } from "@/lib/api/payments";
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

  const [confirmingPaymentId, setConfirmingPaymentId] = useState<number | null>(null);

  const hasActiveFilter = statusFilter !== "all" || dateFilter !== "all" || methodFilter !== "all";

  const statusOptions = [
    {
      label: "Completed",
      value: "completed",
      count: filteredPayments.filter((p) => p.status === "completed").length,
    },
    {
      label: "Pending",
      value: "pending",
      count: filteredPayments.filter((p) => p.status === "pending").length,
    },
    {
      label: "Failed",
      value: "failed",
      count: filteredPayments.filter((p) => p.status === "failed").length,
    },
  ];

  const clearAllFilters = () => {
    setStatusFilter("all");
    setDateFilter("all");
    setMethodFilter("all");
  };

  const handleConfirmPayment = async (id: number) => {
    const payment = filteredPayments.find((item) => item.id === id);
    if (!payment || confirmingPaymentId !== null) return;

    const amount = `${payment.currency_code} ${Number(payment.amount).toLocaleString()}`;
    if (!confirmAction(`Confirm receipt of ${amount}? This will update the invoice balance.`)) return;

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
    {
      label: "Completed",
      value: statusOptions[0].count,
      className: "text-[var(--color-success-text)]",
    },
    {
      label: "Pending",
      value: statusOptions[1].count,
      className: "text-[var(--color-warning-text)]",
    },
    {
      label: "Failed",
      value: statusOptions[2].count,
      className: "text-[var(--color-danger-text)]",
    },
  ];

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
            <button
              type="button"
              onClick={handleExportAllCsv}
              disabled={filteredPayments.length === 0}
              className="w-full h-10 rounded-ui bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white text-sm font-bold flex items-center justify-center gap-1.5 transition-all shadow-sm disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.99]"
            >
              <Upload size={16} aria-hidden="true" /> Export CSV
            </button>
          }
        />

        <div className="pb-4">
          {loading ? (
            <div className="p-12 text-center text-[var(--color-ink-muted)] flex items-center justify-center gap-2">
              <div className="w-5 h-5 rounded-full border-2 border-[var(--color-primary)] border-t-transparent animate-spin" />
              Loading payments...
            </div>
          ) : filteredPayments.length === 0 ? (
            <div className="p-12 text-center">
              <div className="w-16 h-16 rounded-ui bg-[var(--color-surface-hover)] border border-[var(--color-surface-border)] flex items-center justify-center mx-auto mb-4">
                <FileText size={24} className="text-[var(--color-ink-subtle)]" aria-hidden="true" />
              </div>
              <h3 className="text-base font-bold text-[var(--color-ink)] mb-2">No payments found</h3>
              <p className="text-sm text-[var(--color-ink-muted)] mb-4">
                {search || hasActiveFilter
                  ? "Try adjusting your search or filters."
                  : "Payment transactions will appear here once recorded."}
              </p>
              {hasActiveFilter && (
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="text-xs font-bold px-3 py-1.5 rounded-ui bg-[var(--color-primary)]/10 text-[var(--color-primary)] hover:bg-[var(--color-primary)]/20 transition-colors"
                >
                  Clear Filters
                </button>
              )}
            </div>
          ) : (
            <PaymentsTable
              data={filteredPayments}
              onExportCsv={() => {}}
              onDownloadPdf={() => {}}
              onIssueRefund={() => {}}
              onConfirmPayment={handleConfirmPayment}
              confirmingPaymentId={confirmingPaymentId}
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
            <button
              onClick={handleExportAllCsv}
              disabled={filteredPayments.length === 0}
              className="h-9 px-4 rounded-ui bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-all shadow-sm flex-shrink-0 cursor-pointer touch-manipulation active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
              title="Export All to CSV"
            >
              <Upload size={14} aria-hidden="true" /> Export CSV
            </button>
          }
        />

        {loading ? (
          <div className="p-12 text-center text-[var(--color-ink-muted)] flex items-center justify-center gap-2">
            <div className="w-5 h-5 rounded-full border-2 border-[var(--color-primary)] border-t-transparent animate-spin" />
            Loading payments...
          </div>
        ) : filteredPayments.length === 0 ? (
          <div className="p-12 text-center">
            <div className="w-16 h-16 rounded-ui bg-[var(--color-surface-hover)] border border-[var(--color-surface-border)] flex items-center justify-center mx-auto mb-4">
              <FileText size={24} className="text-[var(--color-ink-subtle)]" aria-hidden="true" />
            </div>
            <h3 className="text-base font-bold text-[var(--color-ink)] mb-2">No payments found</h3>
            <p className="text-sm text-[var(--color-ink-muted)] mb-4">
              {search || hasActiveFilter
                ? "Try adjusting your search or filters."
                : "Payment transactions will appear here once recorded."}
            </p>
          </div>
        ) : (
          <>
            <PaymentsTable
              data={paginatedPayments}
              onExportCsv={() => {}}
              onDownloadPdf={() => {}}
              onIssueRefund={() => {}}
              onConfirmPayment={handleConfirmPayment}
              confirmingPaymentId={confirmingPaymentId}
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
