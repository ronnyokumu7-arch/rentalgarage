"use client";

import { APP_MESSAGES } from "@/lib/app-messages";
import { useState, useEffect, useCallback } from "react";
import { FilePlus, Copy, Funnel, Receipt, Scroll, FileText, PaperPlaneTilt } from "@phosphor-icons/react/ssr";
import PrimaryActionButton from "@/components/ui/PrimaryActionButton";
import EmptyState from "@/components/ui/EmptyState";
import SectionCard from "@/components/ui/SectionCard";
import StatusBadge from "@/components/ui/StatusBadge";
import { QUOTATION_STATUS, statusOf } from "@/lib/status";
import MobilePageToolbar from "@/components/ui/MobilePageToolbar";
import ListToolbar, { ToolbarMetric } from "@/components/ui/ListToolbar";
import { useInvoices, type InvoiceFilter } from "@/hooks/financials/useInvoices";
import { useStatusFromUrl } from "@/hooks/useStatusFromUrl";
import InvoicesTable from "./invoices/InvoicesTable";
import RecordPaymentModal from "./invoices/RecordPaymentModal";
import CreateInvoiceModal from "./invoices/CreateInvoiceModal";
import CreateQuotationModal from "./invoices/CreateQuotationModal";
import QuotationsPanel, { hasPanelQuotes } from "./invoices/QuotationsPanel";
import type { PrimaryActionOption } from "@/components/ui/PrimaryActionButton";
import { quotationsApi, type Quotation } from "@/lib/api/invoices";
import type { Invoice } from "@/lib/types";
import toast from "@/lib/notifications";
import Pagination from "@/components/ui/Pagination";
import { useLiveRefresh } from "@/hooks/useLiveRefresh";
import { copyText } from "@/lib/utils/clipboard";
import { formatDay } from "@/lib/format-date";
import PersonName from "@/components/ui/PersonName";

export default function InvoicesTab() {
  const {
    filteredInvoices,
    statusCounts,
    owedCount,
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

  // The Dashboard's "Waiting to be paid" opens this tab with ?status=owed.
  useStatusFromUrl((v) => setStatusFilter(v as InvoiceFilter), ["owed", "overdue", "partially_paid", "sent"]);

  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [quoteModalOpen, setQuoteModalOpen] = useState(false);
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

  const draftCount = statusCounts.draft ?? 0;
  const sentCount = statusCounts.sent ?? 0;
  const paidCount = statusCounts.paid ?? 0;
  const overdueCount = statusCounts.overdue ?? 0;

  const metrics: ToolbarMetric[] = [
    { label: "Draft", value: draftCount, tone: "neutral", filter: "draft" },
    { label: "Sent", value: sentCount, tone: "info", filter: "sent" },
    { label: "Paid", value: paidCount, tone: "success", filter: "paid" },
  ];

  // Generate Invoice offers both documents, like Add Booking and Add Client.
  const createMenu: PrimaryActionOption[] = [
    {
      id: "invoice",
      label: "Generate invoice",
      description: "Bill a booking",
      icon: FileText,
      onSelect: () => setCreateModalOpen(true),
    },
    {
      id: "quote",
      label: "Send a quote",
      description: "Price a trip for a client to accept",
      icon: PaperPlaneTilt,
      onSelect: () => setQuoteModalOpen(true),
    },
  ];

  // Desktop: open quotes sit in a column beside the table; none left, full width.
  const showPanel = hasPanelQuotes(quotations);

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
              { label: "Owed", value: "owed", count: owedCount },
              { label: "Draft", value: "draft", count: draftCount },
              { label: "Sent", value: "sent", count: sentCount },
              { label: "Partially Paid", value: "partially_paid", count: statusCounts.partially_paid ?? 0 },
              { label: "Paid", value: "paid", count: paidCount },
              { label: "Overdue", value: "overdue", count: overdueCount },
              { label: "Void", value: "void" },
            ],
            value: statusFilter === "all" ? null : statusFilter,
            onChange: (value) => setStatusFilter((value || "all") as InvoiceFilter),
            icon: Funnel,
          },
        ]}
        primaryAction={
          <PrimaryActionButton menu={createMenu} icon={FilePlus} fullWidth>
            Generate Invoice
          </PrimaryActionButton>
        }
      />
      <div className={showPanel ? "xl:flex xl:items-start xl:gap-6" : undefined}>
        <div className="mt-3 md:mt-0 min-w-0 flex-1 bg-[var(--color-surface)] rounded-ui border border-[var(--color-surface-border)] shadow-[var(--shadow-card)] overflow-hidden">
          <div className="hidden md:block">
            <ListToolbar
              metrics={metrics}
              attention={{
                label: "Overdue",
                value: overdueCount,
                filter: "overdue",
                tone: "danger",
              }}
              search={search}
              onSearchChange={setSearch}
              searchPlaceholder="Search invoice..."
              filterId="invoice-status"
              filterLabel="Status"
              filterValue={statusFilter === "all" ? null : statusFilter}
              onFilterChange={(value) => setStatusFilter((value || "all") as InvoiceFilter)}
              filterOptions={[
                { label: "Owed", value: "owed", count: owedCount },
                { label: "Draft", value: "draft", count: draftCount },
                { label: "Sent", value: "sent", count: sentCount },
                { label: "Partially Paid", value: "partially_paid", count: statusCounts.partially_paid ?? 0 },
                { label: "Paid", value: "paid", count: paidCount },
                { label: "Overdue", value: "overdue", count: overdueCount },
                { label: "Void", value: "void" },
              ]}
              action={
                <PrimaryActionButton menu={createMenu} icon={FilePlus}>
                  Generate Invoice
                </PrimaryActionButton>
              }
            />
          </div>

          {loading ? (
            <div className="p-12 text-center text-[var(--color-ink-muted)] flex items-center justify-center gap-2">
              <div className="w-5 h-5 rounded-full border-2 border-[var(--color-primary)] border-t-transparent animate-spin" />
              Loading invoices...
            </div>
          ) : filteredInvoices.length === 0 ? (
            <EmptyState
              icon={Receipt}
              title={search || statusFilter !== "all" ? "No invoices match" : "No invoices yet"}
              description={
                search || statusFilter !== "all"
                  ? "Try a different search or status filter."
                  : "Create a quotation to start a client booking, or generate an invoice directly."
              }
            />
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
        {showPanel && (
          <QuotationsPanel
            quotations={quotations}
            onChanged={() => void refetchQuotations(true)}
            className="hidden xl:block w-[340px] shrink-0"
          />
        )}
      </div>

      {/* Phones and narrow screens keep the list under the table for now. */}
      {quotations.length > 0 && (
        <SectionCard
          title="Quotations"
          subtitle="Share one client portal link for each quotation."
          icon={Scroll}
          padding={false}
          className="mt-6 xl:hidden"
        >
          <div className="divide-y divide-surface-border">
            {quotations.map((quotation) => {
              const inactive = ["expired", "declined", "cancelled"].includes(quotation.status);
              return (
                <div
                  key={quotation.id}
                  className="px-6 py-4 flex flex-col sm:flex-row sm:items-center gap-3 justify-between"
                >
                  <div className="min-w-0">
                    <p className="flex items-center gap-2 min-w-0">
                      <span className="text-sm font-semibold text-ink-primary truncate">
                        <PersonName name={quotation.client_name} />
                      </span>
                      <span className="text-xs font-mono text-ink-muted flex-shrink-0">
                        {quotation.quotation_number}
                      </span>
                      <StatusBadge {...statusOf(QUOTATION_STATUS, quotation.status)} size="sm" />
                    </p>
                    <p className="text-xs text-ink-muted mt-1 tabular-nums">
                      {quotation.currency_code} {Number(quotation.amount_due).toLocaleString()} ·{" "}
                      {formatDay(quotation.pickup_at)} – {formatDay(quotation.scheduled_return_at)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await copyText(`${window.location.origin}/portal/${quotation.share_token}`);
                        toast.success(APP_MESSAGES.toastClientPortalLinkCopied);
                      } catch {
                        toast.error(APP_MESSAGES.toastCouldNotCopyTheLink);
                      }
                    }}
                    disabled={inactive}
                    title={inactive ? "This quotation link is no longer active" : undefined}
                    className="shrink-0 h-9 px-3 rounded-ui border border-surface-border bg-surface text-sm font-medium text-ink-secondary inline-flex items-center gap-1.5 cursor-pointer transition-[color,border-color] duration-200 hover:border-primary/40 hover:text-ink-primary disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:border-surface-border"
                  >
                    <Copy size={14} aria-hidden="true" />
                    {quotation.status === "expired" ? "Expired link" : "Copy portal link"}
                  </button>
                </div>
              );
            })}
          </div>
        </SectionCard>
      )}

      <CreateInvoiceModal open={createModalOpen} onClose={() => setCreateModalOpen(false)} onCreated={refetch} />
      <CreateQuotationModal
        open={quoteModalOpen}
        onClose={() => setQuoteModalOpen(false)}
        onCreated={() => refetchQuotations(true)}
      />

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
