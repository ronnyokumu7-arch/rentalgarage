// src/hooks/agency-partners/usePrepareContract.ts
// Prepare a contract: choose the lease period and the start date (new partnerships only), preview it, send it.
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { agencyPartnerKeys, useAgencyPartnerScope } from "@/hooks/agency-partners/agencyPartnerKeys";
import { usePartnerAction } from "@/hooks/agency-partners/usePartnerAction";
import { agencyPartnersApi } from "@/lib/api/agencyPartners";
import { partnerPath, todayInNairobi } from "@/lib/agency-partners/format";

const DAY = /^\d{4}-\d{2}-\d{2}$/;

export function usePrepareContract(partnerId: number, live: boolean, enabled: boolean) {
  const router = useRouter();
  const { scope } = useAgencyPartnerScope();
  const action = usePartnerAction(partnerId);
  const [startsOn, setStartsOn] = useState(todayInNairobi());
  const [lease, setLease] = useState("");
  const date = live ? null : DAY.test(startsOn) ? startsOn : null;
  const months = Number(lease) || null;
  // A live partnership's lease runs from the day it's sent; a new one's from its start date.
  const leaseStart = live ? todayInNairobi() : date;

  const preview = useQuery({
    queryKey: agencyPartnerKeys.contractPreview(scope, partnerId, date, months),
    queryFn: () => agencyPartnersApi.previewContract(partnerId, date, months ?? 0),
    enabled: enabled && months !== null && (live || date !== null),
    retry: false,
    placeholderData: (previous) => previous,
  });

  const send = async () => {
    if (!months) return;
    const result = await action.submit(() => agencyPartnersApi.sendContract(partnerId, date, months));
    if (result) router.push(`${partnerPath(partnerId)}/contract/${result.contract.id}`);
  };

  return {
    startsOn,
    setStartsOn,
    lease,
    setLease,
    leaseStart,
    preview,
    canSend: Boolean(preview.data) && !preview.isPlaceholderData && months !== null && (live || date !== null),
    send,
    sending: action.submitting,
    error: action.error,
    fieldErrors: action.fieldErrors,
  };
}
