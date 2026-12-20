// src/components/agency-partners/dialogs/SuspendPartnerModal.tsx
"use client";

import ReasonModal from "@/components/agency-partners/dialogs/ReasonModal";
import { usePartnerAction } from "@/hooks/agency-partners/usePartnerAction";
import { agencyPartnersApi } from "@/lib/api/agencyPartners";
import type { AgencyPartner } from "@/lib/agency-partners/types";

export default function SuspendPartnerModal({ partner, onClose }: { partner: AgencyPartner; onClose: () => void }) {
  const action = usePartnerAction(partner.id);
  return (
    <ReasonModal
      title={`Suspend ${partner.full_name}?`}
      description="They're signed out and can't use the partner portal until you reactivate them. Their cars, earnings and payouts are not affected."
      submitLabel="Suspend"
      submitting={action.submitting}
      error={action.error}
      fieldError={action.fieldErrors.reason}
      onClose={onClose}
      onSubmit={async (reason) => {
        if (await action.submit(() => agencyPartnersApi.suspend(partner.id, reason))) onClose();
      }}
    />
  );
}
