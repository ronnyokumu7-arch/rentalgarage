"use client";

import { APP_MESSAGES } from "@/lib/app-messages";
import { useState, useEffect, useCallback } from "react";
import { FileText, FilePlus, Copy, Funnel } from "@phosphor-icons/react/ssr";
import MobilePageToolbar from "@/components/ui/MobilePageToolbar";
import ListToolbar, { ToolbarMetric } from "@/components/ui/ListToolbar";
import { useInvoices } from "@/hooks/financials/useInvoices";
import InvoicesTable from "./invoices/InvoicesTable";
import RecordPaymentModal from "./invoices/RecordPaymentModal";
import CreateInvoiceModal from "./invoices/CreateInvoiceModal";
import { quotationsApi, type Quotation } from "@/lib/api/invoices";
import type { Invoice, InvoiceStatus } from "@/lib/types";
import toast from "@/lib/notifications";
import Pagination from "@/components/ui/Pagination";
import { useLiveRefresh } from "@/hooks/useLiveRefresh";

export default function InvoicesTab() {
  const {
    filteredInvoices,
    paginatedInvoices,
    loading,
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    currentPage,
    setCurrentPage,
    totalPages,
    totalItems,
    handleDownload,
    handleCopyLink,
    handleVoid,
    refetch,
  } = useInvoices();

  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [quotations, setQuotations] = useState<Quotation[]>([]);

  // Quiet re-reads (live changes, returning to the tab) never show an error toast.
  const refetchQuotations = useCallback(async (silent = false) => {
    try {
      setQuotations(await quotationsApi.list());
    } catch {
      if (!silent) toast.error(APP_MESSAGES.toastFailedToLoadQuotations);
    }
  }, []);

  useEffect(() => {
    void refetchQuotations();
  }, [refetchQuotations]);

  useLiveRefresh(refetchQuotations, true, ["quotations"]);

  useEffect(() => {
    const refresh = () => void refetchQuotations(true);
    window.addEventListener("quotation:created", refresh);
    return () => window.removeEventListener("quotation:created", refresh);
  }, [refetchQuotations]);

  const voidAndRefetch = useCallback(
    async (invoiceId: number) => {
      await handleVoid(invoiceId);
      await refetch();
    },
    [handleVoid, refetch]
  );

  const draftCount = filteredInvoices.filter((i) => i.status === "draft").length;
  const sentCount = filteredInvoices.filter((i) => i.status === "sent").length;
  const paidCount = filteredInvoices.filter((i) => i.status === "paid").length;

  const metrics: ToolbarMetric[] = [
    { label: "Draft", value: draftCount },
    {
      label: "Sent",
      value: sentCount,
      className: "text-[var(--color-primary-text)]",
    },
    {
      label: "Paid",
      value: paidCount,
      className: "text-[var(--color-success-text)]",
    },
  ];

  const openPaymentModal = (invoice: Invoice) => {
    setSelectedInvoice(invoice);
    setPaymentModalOpen(true);
  };

  return (
    <>
      <MobilePageToolbar
        mobileOnly
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search invoice..."
        filters={[
          {
            id: "invoice-status-mobile",
            label: "Status",
            options: [
              { label: "Draft", value: "draft", count: draftCount },
              { label: "Sent", value: "sent", count: sentCount },
              { label: "Partially Paid", value: "partially_paid" },
              { label: "Paid", value: "paid", count: paidCount },
              { label: "Overdue", value: "overdue" },
              { label: "Void", value: "void" },
            ],
            value: statusFilter === "all" ? null : statusFilter,
            onChange: (value) => setStatusFilter((value || "all") as InvoiceStatus | "all"),
            icon: Funnel,
          },
        ]}
        primaryAction={
          <button
            type="button"
            onClick={() => setCreateModalOpen(true)}
            className="w-full h-10 rounded-ui bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white text-sm font-bold flex items-center justify-center gap-1.5 transition-all shadow-sm cursor-pointer touch-manipulation active:scale-[0.99]"
          >
            <FilePlus size={16} weight="bold" aria-hidden="true" />
            Generate Invoice
          </button>
        }
      />
      <div className="mt-3 md:mt-0 bg-[var(--color-surface)] rounded-ui border border-[var(--color-surface-border)] shadow-[var(--shadow-card)] overflow-hidden">
        <div className="hidden md:block">
          <ListToolbar
            metrics={metrics}
            search={search}
            onSearchChange={setSearch}
            searchPlaceholder="Search invoice..."
            filterId="invoice-status"
            filterLabel="Status"
            filterValue={statusFilter === "all" ? null : statusFilter}
            onFilterChange={(value) => setStatusFilter((value || "all") as InvoiceStatus | "all")}
            filterOptions={[
              { label: "Draft", value: "draft", count: draftCount },
              { label: "Sent", value: "sent", count: sentCount },
              { label: "Partially Paid", value: "partially_paid" },
              { label: "Paid", value: "paid", count: paidCount },
              { label: "Overdue", value: "overdue" },
              { label: "Void", value: "void" },
            ]}
            action={
              <button
                type="button"
                onClick={() => setCreateModalOpen(true)}
                className="h-9 px-4 rounded-ui bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-all shadow-sm flex-shrink-0 cursor-pointer touch-manipulation active:scale-[0.98]"
              >
                <FilePlus size={14} weight="bold" aria-hidden="true" />
                Generate Invoice
              </button>
            }
          />
        </div>

        {loading ? (
          <div className="p-12 text-center text-[var(--color-ink-muted)] flex items-center justify-center gap-2">
            <div className="w-5 h-5 rounded-full border-2 border-[var(--color-primary)] border-t-transparent animate-spin" />
            Loading invoices...
          </div>
        ) : filteredInvoices.length === 0 ? (
          <div className="p-12 text-center">
            <div className="w-16 h-16 rounded-ui bg-[var(--color-surface-hover)] border border-[var(--color-surface-border)] flex items-center justify-center mx-auto mb-4">
              <FileText size={24} className="text-[var(--color-ink-subtle)]" aria-hidden="true" />
            </div>
            <h3 className="text-base font-bold text-[var(--color-ink)] mb-2">No invoices found</h3>
            <p className="text-sm text-[var(--color-ink-muted)] mb-4">
              {search || statusFilter !== "all"
                ? "Try adjusting your search query or status filter."
                : "No invoices yet. Create a quotation to start a client booking."}
            </p>
          </div>
        ) : (
          <>
            <InvoicesTable
              data={paginatedInvoices}
              allData={filteredInvoices}
              onDownload={handleDownload}
              onCopyLink={handleCopyLink}
              onVoid={voidAndRefetch}
              onRecordPayment={openPaymentModal}
              onCreate={() => setCreateModalOpen(true)}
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

      {quotations.length > 0 && (
        <div className="mt-5 bg-[var(--color-surface)] rounded-ui border border-[var(--color-surface-border)] shadow-[var(--shadow-card)] overflow-hidden">
          <div className="px-4 py-3 border-b border-[var(--color-surface-border)]">
            <h2 className="text-sm font-bold text-[var(--color-ink)]">Quotations</h2>
            <p className="text-xs text-[var(--color-ink-muted)] mt-0.5">
              Share one client portal link for each quotation.
            </p>
          </div>
          <div className="divide-y divide-[var(--color-surface-border)]">
            {quotations.map((quotation) => (
              <div
                key={quotation.id}
                className="px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-3 justify-between"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[var(--color-ink)] truncate">
                    {quotation.client_name}{" "}
                    <span className="text-[var(--color-ink-muted)] font-normal">· {quotation.quotation_number}</span>
                  </p>
                  <p className="text-xs text-[var(--color-ink-muted)] mt-0.5">
                    {quotation.status.replaceAll("_", " ")} · {quotation.currency_code}{" "}
                    {Number(quotation.amount_due).toLocaleString()} ·{" "}
                    {new Date(quotation.pickup_at).toLocaleDateString()} –{" "}
                    {new Date(quotation.scheduled_return_at).toLocaleDateString()}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(`${window.location.origin}/portal/${quotation.share_token}`);
                      toast.success(APP_MESSAGES.toastClientPortalLinkCopied);
                    } catch {
                      toast.error(APP_MESSAGES.toastCouldNotCopyTheLink);
                    }
                  }}
                  disabled={["expired", "declined", "cancelled"].includes(quotation.status)}
                  title={
                    ["expired", "declined", "cancelled"].includes(quotation.status)
                      ? "This quotation link is no longer active"
                      : undefined
                  }
                  className="shrink-0 px-3 py-2 rounded-ui border border-[var(--color-surface-border)] text-xs font-semibold text-[var(--color-ink-muted)] hover:bg-[var(--color-surface-hover)] inline-flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Copy size={14} aria-hidden="true" />{" "}
                  {quotation.status === "expired" ? "Expired link" : "Copy portal link"}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <CreateInvoiceModal open={createModalOpen} onClose={() => setCreateModalOpen(false)} onCreated={refetch} />

      <RecordPaymentModal
        invoice={selectedInvoice}
        open={paymentModalOpen}
        onClose={() => {
          setPaymentModalOpen(false);
          setSelectedInvoice(null);
        }}
        onPaymentRecorded={refetch}
      />
    </>
  );
}
