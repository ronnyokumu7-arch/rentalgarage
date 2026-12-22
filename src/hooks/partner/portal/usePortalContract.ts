// src/hooks/partner/portal/usePortalContract.ts
// One contract in the partner portal: read it, sign it, or ask for changes (a note and/or suggested wording).
"use client";

import { useCallback } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "@/lib/notifications";
import { partnerPortalApi } from "@/lib/api/partnerPortal";
import type { ClauseChangeInput, ContractSignInput, PartnerContract } from "@/lib/partner-contract/types";
import { portalKeys, usePortalScope } from "./portalKeys";

export function usePortalContract(id: number) {
  const { scope, ready } = usePortalScope();
  const qc = useQueryClient();
  const contract = useQuery({
    queryKey: portalKeys.contract(scope, id),
    queryFn: () => partnerPortalApi.contract(id),
    enabled: ready && Number.isFinite(id) && id > 0,
    retry: false,
  });

  const settle = useCallback(
    (next: PartnerContract) => {
      qc.setQueryData(portalKeys.contract(scope, id), next);
      void qc.invalidateQueries({ queryKey: portalKeys.contracts(scope) });
      void qc.invalidateQueries({ queryKey: portalKeys.summary(scope) });
      void qc.invalidateQueries({ queryKey: portalKeys.contractChanges(scope, id) });
    },
    [qc, scope, id],
  );

  // Not retried on their own: a signature must never be sent twice by the client.
  const sign = useMutation({
    mutationFn: (input: ContractSignInput) => partnerPortalApi.signContract(id, input),
    retry: false,
    onSuccess: (next) => {
      settle(next);
      toast.success("Signed. Your agency will countersign, and you'll be told when it's done.");
    },
  });

  const askForChanges = useMutation({
    mutationFn: ({ note, changes }: { note: string; changes: ClauseChangeInput[] }) =>
      partnerPortalApi.requestContractChanges(id, note, changes),
    retry: false,
    onSuccess: (next) => {
      settle(next);
      toast.success("Sent. Your agency will look at it and send an updated contract.");
    },
  });

  return {
    contract,
    sign: (input: ContractSignInput) => sign.mutateAsync(input).catch(() => undefined),
    signing: sign.isPending,
    askForChanges: (note: string, changes: ClauseChangeInput[] = []) =>
      askForChanges.mutateAsync({ note, changes }).catch(() => undefined),
    asking: askForChanges.isPending,
  };
}
