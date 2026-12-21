// src/hooks/partner/portal/usePortalContracts.ts
// The partner's contracts: the one to act on first, then the rest. Plus opening and downloading them.
"use client";

import { useCallback, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import toast from "@/lib/notifications";
import { partnerPortalApi } from "@/lib/api/partnerPortal";
import { saveBlob } from "@/lib/download-blob";
import { openDocumentInNewTab } from "@/lib/open-document";
import { currentContract } from "@/lib/partner-contract/format";
import type { PartnerContract } from "@/lib/partner-contract/types";
import { portalKeys, usePortalScope } from "./portalKeys";

export function useContractFiles() {
  const [busy, setBusy] = useState<string | null>(null);

  const openPaper = useCallback(async (contract: PartnerContract) => {
    setBusy(`paper:${contract.id}`);
    const ok = await openDocumentInNewTab(
      () => partnerPortalApi.contractDocumentLink(contract.id),
      () => partnerPortalApi.contractDocumentFile(contract.id),
    );
    setBusy(null);
    if (!ok) toast.error("We couldn't open the signed copy. Please try again.");
  }, []);

  const downloadPdf = useCallback(async (contract: PartnerContract) => {
    setBusy(`pdf:${contract.id}`);
    try {
      saveBlob(await partnerPortalApi.contractPdf(contract.id), `${contract.reference}.pdf`);
    } catch {
      // the api client already showed what went wrong
    } finally {
      setBusy(null);
    }
  }, []);

  return { openPaper, downloadPdf, isBusy: (what: "paper" | "pdf", id: number) => busy === `${what}:${id}` };
}

export function usePortalContracts() {
  const { scope, ready } = usePortalScope();
  const query = useQuery({
    queryKey: portalKeys.contracts(scope),
    queryFn: partnerPortalApi.contracts,
    enabled: ready,
  });
  const contracts = query.data ?? [];
  const current = currentContract(contracts);
  return {
    contracts,
    current,
    earlier: contracts.filter((c) => c.id !== current?.id),
    toSign: contracts.find((c) => c.status === "sent") ?? null,
    loading: query.isPending,
    failed: query.isError,
    retry: () => void query.refetch(),
  };
}
