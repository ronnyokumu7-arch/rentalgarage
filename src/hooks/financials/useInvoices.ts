import { APP_MESSAGES } from "@/lib/app-messages";
import { useState, useEffect, useMemo, useCallback } from "react";
import toast from "@/lib/notifications";
import { invoicesApi } from "@/lib/api/invoices";
import type { Invoice, InvoiceStatus } from "@/lib/types";
import { confirmAction } from "@/lib/utils/confirmAction";
import { useLiveRefresh } from "@/hooks/useLiveRefresh";

export function useInvoices() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<InvoiceStatus | "all">("all");
  const [currentPage, setCurrentPage] = useState(1);
  
  // ✅ MODEL A: Desktop gets 10 rows. Mobile will use the un-sliced filtered list.
  const pageSize = 10;

  const fetchInvoices = useCallback(async () => {
    setLoading(true);
    try {
      const params = {
        page_size: 200, // Fetch enough to cover client-side filtering
        ...(statusFilter !== "all" && { status: statusFilter })
      };
      
      const data = await invoicesApi.list(params);
      setInvoices(data || []);
    } catch (error) {
      console.error("Failed to load invoices", error);
      toast.error(APP_MESSAGES.toastFailedToLoadInvoices);
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    fetchInvoices();
  }, [fetchInvoices]);

  // Payment confirmation and quotation lifecycle changes can happen elsewhere.
  useLiveRefresh(fetchInvoices, true, 60_000);

  // ✅ SINGLE SOURCE OF TRUTH: All filtering happens here, exactly once.
  const filteredInvoices = useMemo(() => {
    let result = invoices;
    
    if (statusFilter !== "all") {
      result = result.filter(i => i.status === statusFilter);
    }
    
    if (search) {
      const q = search.toLowerCase();
      result = result.filter(
        (i) =>
          i.invoice_number.toLowerCase().includes(q) ||
          i.booking_id?.toString().includes(q) ||
          ('booking_ref' in i && String((i as any).booking_ref).toLowerCase().includes(q)) ||
          ('client_name' in i && String((i as any).client_name).toLowerCase().includes(q))
      );
    }
    
    return result;
  }, [invoices, search, statusFilter]);

  // ✅ Desktop pagination slicing
  const totalPages = Math.max(1, Math.ceil(filteredInvoices.length / pageSize));
  const paginatedInvoices = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredInvoices.slice(start, start + pageSize);
  }, [filteredInvoices, currentPage, pageSize]);

  // Reset to page 1 when filters change
  useEffect(() => { 
    setCurrentPage(1); 
  }, [search, statusFilter]);

  // Actions
  const handleDownload = async (id: number) => {
    let loadingToastId: string | undefined;
    try {
      loadingToastId = toast.loading("Generating PDF...");
      const res = await invoicesApi.downloadPdf(id);
      const blob = res.data instanceof Blob ? res.data : new Blob([res.data]);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `Invoice-${id}.pdf`; 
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

      await navigator.clipboard.writeText(fullUrl); 
      
      setInvoices(prev => prev.map(i => 
        i.id === id ? { ...i, share_token: res.share_token } : i
      ));
      
      toast.success(APP_MESSAGES.invoiceLinkCopied);
    } catch (error: any) {
      toast.error(error.response?.data?.detail || APP_MESSAGES.toastFailedToGenerateLink);
    }
  };

  const handleVoid = async (id: number) => {
    if (!confirmAction("Are you sure you want to void this invoice? This action cannot be undone.")) return;
    try {
      const updated = await invoicesApi.void(id);
      setInvoices(prev => prev.map(i => i.id === id ? updated : i));
      toast.success(APP_MESSAGES.toastInvoiceVoidedSuccessfully);
    } catch (error: any) {
      toast.error(error.response?.data?.detail || APP_MESSAGES.toastFailedToVoidInvoice);
    }
  };

  return {
    // ✅ Return BOTH lists so the component can choose based on screen size
    filteredInvoices,    // For mobile cards and metric counts
    paginatedInvoices,   // For desktop table (sliced to 10)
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
    refetch: fetchInvoices,
  };
}
