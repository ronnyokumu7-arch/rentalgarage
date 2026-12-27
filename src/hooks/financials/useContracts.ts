import { APP_MESSAGES } from "@/lib/app-messages";
import { useState, useEffect, useMemo, useCallback } from "react";
import toast from "@/lib/notifications";
import { contractsApi } from "@/lib/api/contracts";
import type { Contract, ContractStatus } from "@/lib/types";
import { confirmAction } from "@/lib/utils/confirmAction";
import { useLiveRefresh } from "@/hooks/useLiveRefresh";
import { useLoadOnChange } from "@/hooks/useLoadOnChange";
import { copyText } from "@/lib/utils/clipboard";
import { useStatusCounts } from "@/hooks/useStatusCounts";

const contractStatusOf = (contract: Contract) => contract.status as string;

const matchesSearch = (c: Contract, search: string) => {
  if (!search) return true;
  const q = search.toLowerCase();
  return (
    c.contract_number.toLowerCase().includes(q) ||
    !!(c.booking_number && c.booking_number.toLowerCase().includes(q)) ||
    !!c.booking_id?.toString().includes(q) ||
    ("booking_ref" in c &&
      String((c as any).booking_ref)
        .toLowerCase()
        .includes(q))
  );
};

export function useContracts() {
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<ContractStatus | "all">("all");
  // Which status the rows were fetched for, so the toolbar counts know a full list.
  const [fetchedFor, setFetchedFor] = useState<ContractStatus | "all">("all");
  const [currentPage, setCurrentPage] = useState(1);

  const pageSize = 10;

  // ✅ FIX: Added 'silent' parameter. Background polls skip loading state and error toasts.
  const fetchContracts = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      try {
        const params = {
          page_size: 200,
          ...(statusFilter !== "all" && { contract_status: statusFilter }),
        };

        const data = await contractsApi.list(params);

        // ✅ DATA NORMALIZATION: Heal historical data inconsistencies
        const normalizedData = (data || []).map((c: any) => {
          if (c.client_signed_at || c.signed_at) {
            return { ...c, status: "signed" as ContractStatus };
          }
          return c;
        });

        setContracts(normalizedData);
        setFetchedFor(statusFilter);
      } catch {
        // Only show error toasts on manual fetches, not silent background polls
        if (!silent) {
          toast.error(APP_MESSAGES.contractsLoadFailed);
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [statusFilter]
  );

  // First load shows loading; filter/search/tab changes reload quietly.
  useLoadOnChange(fetchContracts);

  // Re-reads quietly when contracts change anywhere.
  useLiveRefresh(fetchContracts, true, ["contracts"]);

  // ✅ SINGLE SOURCE OF TRUTH: All filtering happens here, exactly once.
  const matchesOtherFilters = useCallback((c: Contract) => matchesSearch(c, search), [search]);
  const { counts: statusCounts, rowsForAll } = useStatusCounts({
    rows: contracts,
    rowsUnfiltered: fetchedFor === "all",
    statusFilter,
    statusOf: contractStatusOf,
    matches: matchesOtherFilters,
  });

  const filteredContracts = useMemo(() => {
    let result = rowsForAll;

    if (statusFilter !== "all") {
      result = result.filter((c) => c.status === statusFilter);
    }

    if (search) {
      result = result.filter((c) => matchesSearch(c, search));
    }

    return result;
  }, [rowsForAll, search, statusFilter]);

  // ✅ Desktop pagination slicing
  const totalPages = Math.max(1, Math.ceil(filteredContracts.length / pageSize));
  const paginatedContracts = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredContracts.slice(start, start + pageSize);
  }, [filteredContracts, currentPage, pageSize]);

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [search, statusFilter]);

  // Actions
  const handleDownload = async (id: number) => {
    let loadingToastId: string | undefined;
    try {
      loadingToastId = toast.loading("Generating PDF...");
      const res = await contractsApi.downloadPdf(id);

      if (res.data.type === "application/json") {
        const text = await res.data.text();
        const errorData = JSON.parse(text);
        throw new Error(errorData.detail || "Backend failed to generate PDF");
      }

      const blob = res.data instanceof Blob ? res.data : new Blob([res.data]);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `Contract-${id}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      toast.dismiss(loadingToastId);
      toast.success(APP_MESSAGES.pdfDownloaded);
    } catch (error: any) {
      if (loadingToastId) toast.dismiss(loadingToastId);
      let message = "Failed to download PDF";
      const blob = error?.response?.data;
      if (blob instanceof Blob) {
        try {
          const parsed = JSON.parse(await blob.text());
          message = parsed.detail || message;
        } catch {
          /* keep default message */
        }
      } else if (error?.message) {
        message = error.message;
      }
      toast.error(message);
    }
  };

  const handleCopyLink = async (id: number) => {
    try {
      const res = await contractsApi.generateShareLink(id, { skipToast: true });
      const fullUrl = `${window.location.origin}/contracts/view/${res.share_token}`;
      await copyText(fullUrl);

      setContracts((prev) =>
        prev.map((c) => {
          if (c.id === id) {
            const newStatus = c.status === "draft" ? "sent" : c.status;
            return { ...c, status: newStatus, share_token: res.share_token };
          }
          return c;
        })
      );

      toast.success(APP_MESSAGES.toastContractShareLinkCopiedToClipboard);
    } catch (error: any) {
      toast.error(error.response?.data?.detail || APP_MESSAGES.toastFailedToGenerateLink);
    }
  };

  const handleSend = async (id: number) => {
    let loadingToastId: string | undefined;
    try {
      loadingToastId = toast.loading("Sending to client...");
      await contractsApi.sendToClient(id);

      setContracts((prev) => prev.map((c) => (c.id === id ? { ...c, status: "sent" as ContractStatus } : c)));

      toast.dismiss(loadingToastId);
      toast.success(APP_MESSAGES.toastContractSentToClientEmailSuccessfully);
    } catch (error: any) {
      if (loadingToastId) toast.dismiss(loadingToastId);
      toast.error(error.response?.data?.detail || APP_MESSAGES.toastFailedToSendContract);
    }
  };

  const handleVoid = async (id: number) => {
    if (!(await confirmAction("Are you sure you want to void this contract? This action cannot be undone."))) return;
    try {
      const updated = await contractsApi.void(id);
      setContracts((prev) => prev.map((c) => (c.id === id ? updated : c)));
      toast.success(APP_MESSAGES.toastContractVoidedSuccessfully);
    } catch (error: any) {
      toast.error(error.response?.data?.detail || APP_MESSAGES.toastFailedToVoidContract);
    }
  };

  const handleGenerate = async (bookingId: number) => {
    let loadingToastId: string | undefined;
    try {
      loadingToastId = toast.loading("Generating contract...");
      const newContract = await contractsApi.regenerate(bookingId);

      setContracts((prev) => {
        const filtered = prev.filter((c) => c.booking_id !== bookingId);
        return [newContract, ...filtered];
      });

      toast.dismiss(loadingToastId);
      toast.success(APP_MESSAGES.contractGenerated);
      await fetchContracts(true);
      return true;
    } catch (error: any) {
      if (loadingToastId) toast.dismiss(loadingToastId);
      toast.error(error.response?.data?.detail || APP_MESSAGES.toastFailedToGenerateContract);
      return false;
    }
  };

  return {
    filteredContracts,
    statusCounts,
    paginatedContracts,
    loading,
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    currentPage,
    setCurrentPage,
    totalPages,
    totalItems: filteredContracts.length,
    handleDownload,
    handleCopyLink,
    handleSend,
    handleVoid,
    handleGenerate,
    refetch: () => fetchContracts(true), // After an action: re-read quietly (no spinner, list and scroll stay).
  };
}
