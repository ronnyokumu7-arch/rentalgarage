// src/components/agency-partners/dialogs/CarOfferNoteModal.tsx
// Ask for changes on an offered car, or decline it. Both need a note the partner will read.
"use client";

import ReasonModal from "@/components/agency-partners/dialogs/ReasonModal";
import { usePartnerAction } from "@/hooks/agency-partners/usePartnerAction";
import { agencyPartnersApi } from "@/lib/api/agencyPartners";
import type { AgencyPartner, CarOffer } from "@/lib/agency-partners/types";

const COPY = {
  changes: {
    title: "Ask for changes?",
    description: "The partner can fix the details or documents and send it again.",
    label: "What needs changing",
    submit: "Ask for changes",
    tone: "primary",
  },
  decline: {
    title: "Decline this car?",
    description: "The partner can't send this one again; they can offer another car.",
    label: "Reason for the partner",
    submit: "Decline car",
    tone: "danger",
  },
} as const;

interface Props {
  mode: keyof typeof COPY;
  partner: AgencyPartner;
  offer: CarOffer;
  onClose: () => void;
}

export default function CarOfferNoteModal({ mode, partner, offer, onClose }: Props) {
  const action = usePartnerAction(partner.id);
  const copy = COPY[mode];
  const send = mode === "changes" ? agencyPartnersApi.requestCarOfferChanges : agencyPartnersApi.declineCarOffer;
  return (
    <ReasonModal
      title={copy.title}
      subtitle={`${offer.plate_number} · ${offer.year} ${offer.make} ${offer.model}`}
      description={`${copy.description} ${partner.full_name} sees your note.`}
      label={copy.label}
      submitLabel={copy.submit}
      tone={copy.tone}
      submitting={action.submitting}
      error={action.error}
      fieldError={action.fieldErrors.note}
      onClose={onClose}
      onSubmit={async (note) => {
        if (await action.submit(() => send(partner.id, offer.id, note))) onClose();
      }}
    />
  );
}
