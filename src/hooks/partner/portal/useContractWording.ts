// src/hooks/partner/portal/useContractWording.ts
// A contract's wording history for the partner: their suggestions and the answers, earlier versions,
// today's wording of a signed contract, and suggesting changes to it.
"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "@/lib/notifications";
import { partnerPortalApi } from "@/lib/api/partnerPortal";
import { plural } from "@/lib/partner-contract/changes";
import type { ClauseChangeInput, PartnerContract } from "@/lib/partner-contract/types";
import { portalKeys, usePortalScope } from "./portalKeys";

export function useContractWording(contract: PartnerContract | undefined, suggestingOnSigned: boolean) {
  const { scope, ready } = usePortalScope();
  const qc = useQueryClient();
  const id = contract?.id ?? 0;
  const isContract = contract?.kind === "contract" && contract.method === "digital";

  const changes = useQuery({
    queryKey: portalKeys.contractChanges(scope, id),
    queryFn: () => partnerPortalApi.contractChanges(id),
    enabled: ready && isContract,
  });
  const versions = useQuery({
    queryKey: portalKeys.contractVersions(scope, id),
    queryFn: () => partnerPortalApi.contractVersions(id),
    enabled: ready && isContract && (contract?.version ?? 1) > 1,
  });
  const wording = useQuery({
    queryKey: portalKeys.contractWording(scope, id),
    queryFn: () => partnerPortalApi.contractWording(id),
    enabled: ready && isContract && contract?.status === "signed",
  });

  const suggest = useMutation({
    mutationFn: (items: ClauseChangeInput[]) => partnerPortalApi.suggestContractChanges(id, items),
    retry: false,
    onSuccess: (added) => {
      void qc.invalidateQueries({ queryKey: portalKeys.contractChanges(scope, id) });
      toast.success(
        `Sent ${plural(added.length, "suggestion", "suggestions")}. Accepted ones come to you in an add-on to sign.`
      );
    },
  });

  const previous = versions.data?.[versions.data.length - 1] ?? null;
  return {
    changes: changes.data ?? [],
    previous,
    /** Earlier versions, oldest first (the current one is the contract itself). */
    versions: versions.data ?? [],
    /** Signed contract: the wording today (signed add-ons applied). */
    signedWording: suggestingOnSigned || contract?.status === "signed" ? (wording.data ?? null) : null,
    suggest: (items: ClauseChangeInput[]) => suggest.mutateAsync(items).catch(() => null),
    suggesting: suggest.isPending,
  };
}
