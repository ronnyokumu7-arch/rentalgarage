"use client";

import { useState, useEffect, useCallback } from "react";
import { FileText, Signature as FileSignature, Funnel } from "@phosphor-icons/react/ssr";
import MobilePageToolbar from "@/components/ui/MobilePageToolbar";
import { useSearchParams, useRouter } from "next/navigation";
import { useFocusFromUrl } from "@/hooks/useFocusFromUrl";
import ListToolbar, { ToolbarMetric } from "@/components/ui/ListToolbar";
import { useContracts } from "@/hooks/financials/useContracts";
import ContractsTable from "./contracts/ContractsTable";
import PrimaryActionButton from "@/components/ui/PrimaryActionButton";
import EmptyState from "@/components/ui/EmptyState";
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

  // A contract a Recent Activity card points at (?contract=ID): highlighted below.
  const focusId = useFocusFromUrl({
    param: "contract",
    items: filteredContracts,
    loading,
    pageSize: 10,
    setCurrentPage,
    filtersKey: `${search}|${statusFilter}`,
  });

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

  // Returning to the tab is handled quietly by live sync (useLiveRefresh in useContracts).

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
          <PrimaryActionButton
            onClick={() => {
              setGenerateForId(null);
              setShowGenerateModal(true);
            }}
            icon={FileSignature}
            fullWidth
          >
            Generate Contract
          </PrimaryActionButton>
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
              <PrimaryActionButton
                onClick={() => {
                  setGenerateForId(null);
                  setShowGenerateModal(true);
                }}
                icon={FileSignature}
              >
                Generate Contract
              </PrimaryActionButton>
            }
          />
        </div>

        {loading ? (
          <div className="p-12 text-center text-[var(--color-ink-muted)] flex items-center justify-center gap-2">
            <div className="w-5 h-5 rounded-full border-2 border-[var(--color-primary)] border-t-transparent animate-spin" />
            Loading contracts...
          </div>
        ) : filteredContracts.length === 0 ? (
          <EmptyState
            icon={FileText}
            title={search || statusFilter !== "all" ? "No contracts match" : "No contracts yet"}
            description={
              search || statusFilter !== "all"
                ? "Try a different search or status filter."
                : "Generate a contract for a pending or confirmed booking."
            }
          />
        ) : (
          <>
            <ContractsTable
              data={paginatedContracts as any}
              allData={filteredContracts as any}
              highlightId={focusId}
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
