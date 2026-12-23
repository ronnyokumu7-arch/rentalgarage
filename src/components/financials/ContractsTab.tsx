"use client";

import { useState, useEffect, useCallback } from "react";
import { FileText, Signature as FileSignature, Funnel } from "@phosphor-icons/react/ssr";
import MobilePageToolbar from "@/components/ui/MobilePageToolbar";
import { useSearchParams, useRouter } from "next/navigation";
import ListToolbar, { ToolbarMetric } from "@/components/ui/ListToolbar";
import { useContracts } from "@/hooks/financials/useContracts";
import ContractsTable from "./contracts/ContractsTable";
import GenerateContractModal from "./contracts/GenerateContractModal";
import type { ContractStatus } from "@/lib/types";
import Pagination from "@/components/ui/Pagination";

export default function ContractsTab() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const {
    filteredContracts,
    paginatedContracts,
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
    handleSend,
    handleVoid,
    refetch,
  } = useContracts();

  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [_generateForId, setGenerateForId] = useState<number | null>(null);

  useEffect(() => {
    const statusFromUrl = searchParams.get("status");
    if (statusFromUrl && statusFromUrl !== statusFilter) {
      setStatusFilter(statusFromUrl as ContractStatus | "all");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const searchFromUrl = searchParams.get("search");
  useEffect(() => {
    if (searchFromUrl !== null && searchFromUrl !== search) {
      setSearch(searchFromUrl);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchFromUrl]);

  useEffect(() => {
    if ((searchParams.get("tab") || "overview") !== "contracts") return;

    const existingSearch = searchParams.get("search");
    let targetSearch = statusFilter !== "all" ? `tab=contracts&status=${statusFilter}` : "tab=contracts";
    if (existingSearch) {
      targetSearch += `&search=${encodeURIComponent(existingSearch)}`;
    }

    if (searchParams.toString() !== targetSearch) {
      router.replace(`/dashboard/financials?${targetSearch}`, {
        scroll: false,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter, searchParams]);

  useEffect(() => {
    const handleFocus = () => refetch();
    window.addEventListener("focus", handleFocus);
    return () => window.removeEventListener("focus", handleFocus);
  }, [refetch]);

  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === "visible") refetch();
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () => window.removeEventListener("visibilitychange", handleVisibility);
  }, [refetch]);

  const sendAndRefetch = useCallback(
    async (contractId: number) => {
      await handleSend(contractId);
      await refetch();
    },
    [handleSend, refetch]
  );

  const voidAndRefetch = useCallback(
    async (contractId: number) => {
      await handleVoid(contractId);
      await refetch();
    },
    [handleVoid, refetch]
  );

  const draftCount = filteredContracts.filter((c) => c.status === "draft").length;
  const sentCount = filteredContracts.filter((c) => c.status === "sent").length;
  const signedCount = filteredContracts.filter((c) => c.status === "signed").length;

  const metrics: ToolbarMetric[] = [
    { label: "Draft", value: draftCount },
    {
      label: "Sent",
      value: sentCount,
      className: "text-[var(--color-primary-text)]",
    },
    {
      label: "Signed",
      value: signedCount,
      className: "text-[var(--color-success-text)]",
    },
  ];

  return (
    <>
      <MobilePageToolbar
        mobileOnly
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search contract or booking..."
        filters={[
          {
            id: "contract-status-mobile",
            label: "Status",
            options: [
              { label: "Draft", value: "draft", count: draftCount },
              { label: "Sent", value: "sent", count: sentCount },
              { label: "Signed", value: "signed", count: signedCount },
              { label: "Void", value: "void" },
            ],
            value: statusFilter === "all" ? null : statusFilter,
            onChange: (value) => setStatusFilter((value || "all") as ContractStatus | "all"),
            icon: Funnel,
          },
        ]}
        primaryAction={
          <button
            type="button"
            onClick={() => {
              setGenerateForId(null);
              setShowGenerateModal(true);
            }}
            className="w-full h-10 rounded-ui bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white text-sm font-bold flex items-center justify-center gap-1.5 transition-all shadow-sm cursor-pointer touch-manipulation active:scale-[0.99]"
          >
            <FileSignature size={16} weight="bold" aria-hidden="true" />
            Generate Contract
          </button>
        }
      />
      <div className="mt-3 md:mt-0 bg-[var(--color-surface)] rounded-ui border border-[var(--color-surface-border)] shadow-[var(--shadow-card)] overflow-hidden">
        <div className="hidden md:block">
          <ListToolbar
            metrics={metrics}
            search={search}
            onSearchChange={setSearch}
            searchPlaceholder="Search contract or booking..."
            filterId="contract-status"
            filterLabel="Status"
            filterValue={statusFilter === "all" ? null : statusFilter}
            onFilterChange={(value) => setStatusFilter((value || "all") as ContractStatus | "all")}
            filterOptions={[
              { label: "Draft", value: "draft", count: draftCount },
              { label: "Sent", value: "sent", count: sentCount },
              { label: "Signed", value: "signed", count: signedCount },
              { label: "Void", value: "void" },
            ]}
            action={
              <button
                type="button"
                onClick={() => {
                  setGenerateForId(null);
                  setShowGenerateModal(true);
                }}
                className="h-9 px-4 rounded-ui bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-all shadow-sm flex-shrink-0 cursor-pointer touch-manipulation active:scale-[0.98]"
              >
                <FileSignature size={14} weight="bold" aria-hidden="true" />
                Generate Contract
              </button>
            }
          />
        </div>

        {loading ? (
          <div className="p-12 text-center text-[var(--color-ink-muted)] flex items-center justify-center gap-2">
            <div className="w-5 h-5 rounded-full border-2 border-[var(--color-primary)] border-t-transparent animate-spin" />
            Loading contracts...
          </div>
        ) : filteredContracts.length === 0 ? (
          <div className="p-12 text-center">
            <div className="w-16 h-16 rounded-ui bg-[var(--color-surface-hover)] border border-[var(--color-surface-border)] flex items-center justify-center mx-auto mb-4">
              <FileText size={24} className="text-[var(--color-ink-subtle)]" aria-hidden="true" />
            </div>
            <h3 className="text-base font-bold text-[var(--color-ink)] mb-2">No contracts found</h3>
            <p className="text-sm text-[var(--color-ink-muted)] mb-4">
              {search || statusFilter !== "all"
                ? "Try adjusting your search query or status filter."
                : "Click 'Generate Contract' above to create contracts for pending or confirmed bookings."}
            </p>
          </div>
        ) : (
          <>
            <ContractsTable
              data={paginatedContracts as any}
              allData={filteredContracts as any}
              onDownload={handleDownload}
              onCopyLink={handleCopyLink}
              onSend={sendAndRefetch}
              onVoid={voidAndRefetch}
              onGenerate={(id) => {
                setGenerateForId(id);
                setShowGenerateModal(true);
              }}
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

      <GenerateContractModal
        open={showGenerateModal}
        onClose={() => {
          setShowGenerateModal(false);
          setGenerateForId(null);
        }}
        onGenerated={() => {
          setShowGenerateModal(false);
          setGenerateForId(null);
          refetch();
        }}
      />
    </>
  );
}
