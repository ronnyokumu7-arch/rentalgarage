// src/components/agency-partners/dialogs/CancelContractModal.tsx
// Cancel a contract or add-on before it is signed. The partner sees the reason.
"use client";

import ReasonModal from "@/components/agency-partners/dialogs/ReasonModal";
import { usePartnerAction } from "@/hooks/agency-partners/usePartnerAction";
import { agencyPartnersApi } from "@/lib/api/agencyPartners";
import type { AgencyPartner } from "@/lib/agency-partners/types";
import { docName } from "@/lib/partner-contract/format";
import type { PartnerContract } from "@/lib/partner-contract/types";

interface Props {
  partner: AgencyPartner;
  contract: PartnerContract;
  onClose: () => void;
}

export default function CancelContractModal({ partner, contract, onClose }: Props) {
  const action = usePartnerAction(partner.id);
  const name = docName(contract);
  return (
    <ReasonModal
      title={`Cancel this ${name}?`}
      subtitle={contract.reference}
      description={`${partner.full_name} won't be able to sign it, and sees your reason. ${
        contract.kind === "addendum" ? "Nothing in it changes. " : ""
      }You can send a new one afterwards.`}
      label="Reason for the partner"
      submitLabel={`Cancel ${name}`}
      tone="danger"
      submitting={action.submitting}
      error={action.error}
      fieldError={action.fieldErrors.reason}
      onClose={onClose}
      onSubmit={async (reason) => {
        if (await action.submit(() => agencyPartnersApi.cancelContract(partner.id, contract.id, reason))) onClose();
      }}
    />
  );
}
