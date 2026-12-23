// src/components/agency-partners/dialogs/AccessLinkDialog.tsx
// Invited partner: re-send the invite (and show the link).
// Active partner who lost access: email a sign-in link; they're signed out everywhere.
"use client";

import { useState } from "react";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import Modal from "@/components/ui/Modal";
import InviteLinkPanel from "@/components/agency-partners/shared/InviteLinkPanel";
import { usePartnerAction } from "@/hooks/agency-partners/usePartnerAction";
import { agencyPartnersApi } from "@/lib/api/agencyPartners";
import type { AgencyPartner } from "@/lib/agency-partners/types";

export default function AccessLinkDialog({ partner, onClose }: { partner: AgencyPartner; onClose: () => void }) {
  const action = usePartnerAction(partner.id);
  const [link, setLink] = useState<string | null>(null);
  const neverSetUp = partner.account_status === "invited";

  if (link) {
    return (
      <Modal
        open
        onClose={onClose}
        title="Invite sent again"
        subtitle={partner.full_name}
        footer={
          <div className="flex justify-end px-5 py-4 sm:px-6">
            <button
              type="button"
              onClick={onClose}
              className="btn-primary rounded-ui px-5 py-2.5 text-sm font-semibold"
            >
              Done
            </button>
          </div>
        }
      >
        <InviteLinkPanel name={partner.full_name} email={partner.email} link={link} />
      </Modal>
    );
  }

  const send = async () => {
    const result = await action.submit(() => agencyPartnersApi.sendAccessLink(partner.id));
    if (!result) return;
    if (result.invite_link) setLink(result.invite_link);
    else onClose();
  };

  return (
    <ConfirmDialog
      open
      onClose={() => !action.submitting && onClose()}
      onConfirm={send}
      loading={action.submitting}
      variant={neverSetUp ? "info" : "warning"}
      title={neverSetUp ? "Re-send invite?" : "Send a sign-in link?"}
      message={
        neverSetUp
          ? `We'll email ${partner.email} a new setup link. The old one stops working.`
          : `Use this if ${partner.full_name} can't get in. Their current password stops working, they're signed out everywhere, and we email ${partner.email} a link to choose a new one.`
      }
      confirmLabel={neverSetUp ? "Re-send invite" : "Send link"}
    />
  );
}
