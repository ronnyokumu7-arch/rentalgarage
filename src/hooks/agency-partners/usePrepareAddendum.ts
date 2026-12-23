// src/hooks/agency-partners/usePrepareAddendum.ts
// Preview the add-on for the new cars and rates waiting now (and, if chosen, a lease renewal), then send it.
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { agencyPartnerKeys, useAgencyPartnerScope } from "@/hooks/agency-partners/agencyPartnerKeys";
import { usePartnerAction } from "@/hooks/agency-partners/usePartnerAction";
import { agencyPartnersApi } from "@/lib/api/agencyPartners";
import { addDays, partnerPath, todayInNairobi } from "@/lib/agency-partners/format";

/** Where a renewal starts: the day after the current lease, or today if it has none or it's over. */
export function renewalFirstDay(leaseEndsOn: string | null | undefined): string {
  const today = todayInNairobi();
  return leaseEndsOn && leaseEndsOn >= today ? addDays(leaseEndsOn, 1) : today;
}

export function usePrepareAddendum(partnerId: number, enabled: boolean) {
  const router = useRouter();
  const { scope } = useAgencyPartnerScope();
  const action = usePartnerAction(partnerId);
  const [renew, setRenew] = useState("");
  const months = Number(renew) || null;

  const preview = useQuery({
    queryKey: agencyPartnerKeys.addendumPreview(scope, partnerId, months),
    queryFn: () => agencyPartnersApi.previewAddendum(partnerId, months),
    enabled,
    retry: false,
    placeholderData: (previous) => previous,
  });

  const send = async () => {
    const result = await action.submit(() => agencyPartnersApi.sendAddendum(partnerId, months));
    if (result) router.push(`${partnerPath(partnerId)}/contract/${result.contract.id}`);
  };

  return {
    renew,
    setRenew,
    preview,
    /** Nothing waiting and no renewal chosen. */
    empty: preview.isError && !preview.isPending,
    canSend: Boolean(preview.data) && !preview.isPlaceholderData && !preview.isError,
    send,
    sending: action.submitting,
    error: action.error,
  };
}
