// src/hooks/agency-partners/useAgencyContract.ts
// One contract on the agency side: send it again, or countersign it.
"use client";

import { useState } from "react";
import { usePartnerAction } from "@/hooks/agency-partners/usePartnerAction";
import { usePartnerContracts } from "@/hooks/agency-partners/usePartnerContracts";
import { agencyPartnersApi } from "@/lib/api/agencyPartners";
import { todayInNairobi } from "@/lib/agency-partners/format";
import type { ContractSignInput } from "@/lib/partner-contract/types";

export function useAgencyContract(partnerId: number, contractId: number) {
  const list = usePartnerContracts(partnerId);
  const action = usePartnerAction(partnerId);
  const contract = list.contracts.find((c) => c.id === contractId) ?? null;
  const [startsOn, setStartsOn] = useState<string | null>(null);
  // Contracts carry a lease; prefill the one it was sent with (older contracts have none yet).
  const [lease, setLease] = useState<string | null>(null);
  const leaseValue = lease ?? (contract?.terms?.lease_months ? String(contract.terms.lease_months) : "");

  const resend = (live: boolean) =>
    action.submit(() =>
      agencyPartnersApi.resendContract(
        partnerId,
        contractId,
        live ? null : (startsOn ?? contract?.starts_on ?? null),
        // Add-ons keep their renewal (if any); contracts send the chosen lease.
        contract?.kind === "contract" ? Number(leaseValue) || null : undefined,
      ),
    );

  const countersign = (input: ContractSignInput) =>
    action.submit(() => agencyPartnersApi.countersignContract(partnerId, contractId, input));

  return {
    ...list,
    contract,
    missing: !list.loading && !list.failed && contract === null,
    startsOn: startsOn ?? contract?.starts_on ?? "",
    setStartsOn,
    lease: leaseValue,
    setLease,
    /** Where a re-sent contract's lease would start: today if the partnership is live, else its start date. */
    leaseStart: (live: boolean) => (live ? todayInNairobi() : (startsOn ?? contract?.starts_on ?? null)),
    resend,
    countersign,
    submitting: action.submitting,
    error: action.error,
    fieldErrors: action.fieldErrors,
  };
}
