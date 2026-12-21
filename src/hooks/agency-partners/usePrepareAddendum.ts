// src/hooks/agency-partners/usePrepareAddendum.ts
// Preview the add-on for the new cars and rates waiting now, then send it.
"use client";

import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { agencyPartnerKeys, useAgencyPartnerScope } from "@/hooks/agency-partners/agencyPartnerKeys";
import { usePartnerAction } from "@/hooks/agency-partners/usePartnerAction";
import { agencyPartnersApi } from "@/lib/api/agencyPartners";
import { partnerPath } from "@/lib/agency-partners/format";

export function usePrepareAddendum(partnerId: number, enabled: boolean) {
  const router = useRouter();
  const { scope } = useAgencyPartnerScope();
  const action = usePartnerAction(partnerId);

  const preview = useQuery({
    queryKey: agencyPartnerKeys.addendumPreview(scope, partnerId),
    queryFn: () => agencyPartnersApi.previewAddendum(partnerId),
    enabled,
    retry: false,
  });

  const send = async () => {
    const result = await action.submit(() => agencyPartnersApi.sendAddendum(partnerId));
    if (result) router.push(`${partnerPath(partnerId)}/contract/${result.contract.id}`);
  };

  return {
    preview,
    canSend: Boolean(preview.data) && !preview.isFetching,
    send,
    sending: action.submitting,
    error: action.error,
  };
}
