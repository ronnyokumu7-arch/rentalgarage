import { APP_MESSAGES } from "@/lib/app-messages";
import { useState, useEffect, useMemo, useCallback } from "react";
import toast from "@/lib/notifications";
import { invoicesApi } from "@/lib/api/invoices";
import type { Invoice, InvoiceStatus } from "@/lib/types";
import { confirmAction } from "@/lib/utils/confirmAction";
import { useLiveRefresh } from "@/hooks/useLiveRefresh";
import { useLoadOnChange } from "@/hooks/useLoadOnChange";
import { copyText } from "@/lib/utils/clipboard";
import { useStatusCounts } from "@/hooks/useStatusCounts";
import { invoiceFileName } from "@/lib/invoice-document";

const matchesSearch = (invoice: Invoice, search: string) => {
  if (!search) return true;
  const q = search.toLowerCase();
  return (
    invoice.invoice_number.toLowerCase().includes(q) ||
    !!invoice.booking_id?.toString().includes(q) ||
    ("booking_ref" in invoice &&
      String((invoice as any).booking_ref)
        .toLowerCase()
        .includes(q)) ||
    ("client_name" in invoice &&
      String((invoice as any).client_name)
        .toLowerCase()
        .includes(q))
  );
};

const invoiceStatusOf = (invoice: Invoice) => invoice.status;

export function useInvoices() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<InvoiceStatus | "all">("all");
  // Which status the rows were fetched for, so the toolbar counts know a full list.
  const [fetchedFor, setFetchedFor] = useState<InvoiceStatus | "all">("all");
  const [currentPage, setCurrentPage] = useState(1);

  const pageSize = 10;

  // ✅ FIX: Added 'silent' parameter. Background polls skip loading state.
  const fetchInvoices = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      try {
        const params = {
          page_size: 200,
          ...(statusFilter !== "all" && { status: statusFilter }),
        };

        const data = await invoicesApi.list(params);
        setInvoices(data || []);
        setFetchedFor(statusFilter);
      } catch (error) {
        console.error("Failed to load invoices", error);
        // Only show error toasts on manual fetches, not silent background polls
        if (!silent) {
          toast.error(APP_MESSAGES.toastFailedToLoadInvoices);
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [statusFilter]
  );

  // First load shows loading; filter/search/tab changes reload quietly.
  useLoadOnChange(fetchInvoices);

  // Re-reads quietly when invoices change anywhere.
  useLiveRefresh(fetchInvoices, true, ["invoices"]);

  const matchesOtherFilters = useCallback((i: Invoice) => matchesSearch(i, search), [search]);
  const { counts: statusCounts, rowsForAll } = useStatusCounts({
    rows: invoices,
    rowsUnfiltered: fetchedFor === "all",
    statusFilter,
    statusOf: invoiceStatusOf,
    matches: matchesOtherFilters,
  });

  const filteredInvoices = useMemo(() => {
    let result = rowsForAll;

    if (statusFilter !== "all") {
      result = result.filter((i) => i.status === statusFilter);
    }

    if (search) {
      result = result.filter((i) => matchesSearch(i, search));
    }

    return result;
  }, [rowsForAll, search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredInvoices.length / pageSize));
  const paginatedInvoices = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredInvoices.slice(start, start + pageSize);
  }, [filteredInvoices, currentPage, pageSize]);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, statusFilter]);

  const handleDownload = async (id: number) => {
    let loadingToastId: string | undefined;
    try {
      loadingToastId = toast.loading("Generating PDF...");
      const res = await invoicesApi.downloadPdf(id);
      const blob = res.data instanceof Blob ? res.data : new Blob([res.data]);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      // Fully paid: the PDF is a receipt, and is named so.
      link.download = invoiceFileName(invoices.find((inv) => inv.id === id) ?? {}, id);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      toast.dismiss(loadingToastId);
      toast.success(APP_MESSAGES.pdfDownloaded);
    } catch {
      if (loadingToastId) toast.dismiss(loadingToastId);
      toast.error(APP_MESSAGES.pdfDownloadFailed);
    }
  };

  const handleCopyLink = async (id: number) => {
    try {
      const res = await invoicesApi.generateShareLink(id, { skipToast: true });
      const fullUrl = `${window.location.origin}/invoice/${res.share_token}`;

      await copyText(fullUrl);

      setInvoices((prev) => prev.map((i) => (i.id === id ? { ...i, share_token: res.share_token } : i)));

      toast.success(APP_MESSAGES.invoiceLinkCopied);
    } catch (error: any) {
      toast.error(error.response?.data?.detail || APP_MESSAGES.toastFailedToGenerateLink);
    }
  };

  const handleVoid = async (id: number) => {
    if (!(await confirmAction("Are you sure you want to void this invoice? This action cannot be undone."))) return;
    try {
      const updated = await invoicesApi.void(id);
      setInvoices((prev) => prev.map((i) => (i.id === id ? updated : i)));
      toast.success(APP_MESSAGES.toastInvoiceVoidedSuccessfully);
    } catch (error: any) {
      toast.error(error.response?.data?.detail || APP_MESSAGES.toastFailedToVoidInvoice);
    }
  };

  return {
    filteredInvoices,
    statusCounts,
    paginatedInvoices,
    loading,
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    currentPage,
    setCurrentPage,
    totalPages,
    totalItems: filteredInvoices.length,
    handleDownload,
    handleCopyLink,
    handleVoid,
    refetch: () => fetchInvoices(true), // After an action: re-read quietly (no spinner, list and scroll stay).
  };
}
