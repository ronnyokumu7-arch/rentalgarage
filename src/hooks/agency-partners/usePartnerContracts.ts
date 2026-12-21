// src/hooks/agency-partners/usePartnerContracts.ts
// A partner's contracts (open one first), plus opening a paper copy and downloading a PDF.
"use client";

import { useCallback, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import toast from "@/lib/notifications";
import { agencyPartnersApi } from "@/lib/api/agencyPartners";
import { agencyPartnerKeys, useAgencyPartnerScope } from "@/hooks/agency-partners/agencyPartnerKeys";
import { saveBlob } from "@/lib/download-blob";
import { openDocumentInNewTab } from "@/lib/open-document";
import { currentContract } from "@/lib/partner-contract/format";
import type { PartnerContract } from "@/lib/partner-contract/types";

export function usePartnerContracts(partnerId: number) {
  const { scope, isAdmin } = useAgencyPartnerScope();
  const [busy, setBusy] = useState<string | null>(null);
  const query = useQuery({
    queryKey: agencyPartnerKeys.contracts(scope, partnerId),
    queryFn: () => agencyPartnersApi.contracts(partnerId),
    enabled: isAdmin && Number.isFinite(partnerId),
  });

  const openPaper = useCallback(
    async (contract: PartnerContract) => {
      setBusy(`paper:${contract.id}`);
      const ok = await openDocumentInNewTab(
        () => agencyPartnersApi.contractDocumentLink(partnerId, contract.id),
        () => agencyPartnersApi.contractDocumentFile(partnerId, contract.id),
      );
      setBusy(null);
      if (!ok) toast.error("We couldn't open the signed copy. Please try again.");
    },
    [partnerId],
  );

  const downloadPdf = useCallback(
    async (contract: PartnerContract) => {
      setBusy(`pdf:${contract.id}`);
      try {
        saveBlob(await agencyPartnersApi.contractPdf(partnerId, contract.id), `${contract.reference}.pdf`);
      } catch {
        // the api client already showed what went wrong
      } finally {
        setBusy(null);
      }
    },
    [partnerId],
  );

  const contracts = query.data ?? [];
  return {
    contracts,
    current: currentContract(contracts),
    loading: query.isPending,
    failed: query.isError,
    retry: () => void query.refetch(),
    openPaper,
    downloadPdf,
    isBusy: (what: "paper" | "pdf", id: number) => busy === `${what}:${id}`,
  };
}
