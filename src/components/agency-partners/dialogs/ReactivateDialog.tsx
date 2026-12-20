// src/components/agency-partners/dialogs/ReactivateDialog.tsx
"use client";

import ConfirmDialog from "@/components/ui/ConfirmDialog";
import { usePartnerAction } from "@/hooks/agency-partners/usePartnerAction";
import { agencyPartnersApi } from "@/lib/api/agencyPartners";
import type { AgencyPartner } from "@/lib/agency-partners/types";

export default function ReactivateDialog({ partner, onClose }: { partner: AgencyPartner; onClose: () => void }) {
  const action = usePartnerAction(partner.id);
  return (
    <ConfirmDialog
      open
      onClose={() => !action.submitting && onClose()}
      onConfirm={async () => {
        if (await action.submit(() => agencyPartnersApi.reactivate(partner.id))) onClose();
      }}
      loading={action.submitting}
      variant="success"
      title={`Reactivate ${partner.full_name}?`}
      message="They can sign in to the partner portal again with their existing password."
      confirmLabel="Reactivate"
    />
  );
}
