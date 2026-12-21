// src/components/agency-partners/dialogs/ApproveCarOfferModal.tsx
// Accept an offered car: set what the partner earns and what clients pay.
// The car joins the fleet awaiting activation, linked to the partner.
"use client";

import { useState } from "react";
import { Gauge, Tag } from "@phosphor-icons/react";
import FormModal from "@/components/forms/FormModal";
import TextAreaField from "@/components/forms/TextAreaField";
import TextField from "@/components/forms/TextField";
import RateField from "@/components/agency-partners/dialogs/RateField";
import { usePartnerAction } from "@/hooks/agency-partners/usePartnerAction";
import { agencyPartnersApi } from "@/lib/api/agencyPartners";
import { parseAmount } from "@/lib/agency-partners/format";
import type { AgencyPartner, CarOffer } from "@/lib/agency-partners/types";

interface Props {
  partner: AgencyPartner;
  offer: CarOffer;
  onClose: () => void;
}

export default function ApproveCarOfferModal({ partner, offer, onClose }: Props) {
  const action = usePartnerAction(partner.id);
  const [partnerRate, setPartnerRate] = useState("");
  const [clientRate, setClientRate] = useState("");
  const [mileage, setMileage] = useState(offer.current_mileage === null ? "" : String(offer.current_mileage));
  const [note, setNote] = useState("");
  const partnerAmount = parseAmount(partnerRate);
  const clientAmount = parseAmount(clientRate);

  const submit = async () => {
    if (!partnerAmount || !clientAmount) return;
    const ok = await action.submit(() =>
      agencyPartnersApi.approveCarOffer(partner.id, offer.id, {
        partner_daily_rate: partnerAmount,
        client_daily_rate: clientAmount,
        ...(mileage ? { current_mileage: Number(mileage) } : {}),
        ...(note.trim() ? { note: note.trim() } : {}),
      }),
    );
    if (ok) onClose();
  };

  return (
    <FormModal
      open
      onClose={onClose}
      title="Accept this car"
      subtitle={`${offer.plate_number} · ${offer.year} ${offer.make} ${offer.model}`}
      submitLabel="Accept car"
      submitting={action.submitting}
      error={action.error}
      submitDisabled={!partnerAmount || !clientAmount}
      onSubmit={submit}
    >
      <RateField value={partnerRate} onChange={setPartnerRate} error={action.fieldErrors.partner_daily_rate} autoFocus />
      <TextField
        label="Client price per day (KES)"
        icon={Tag}
        required
        inputMode="decimal"
        autoComplete="off"
        placeholder="e.g. 4,500"
        value={clientRate}
        onChange={(e) => setClientRate(e.target.value)}
        error={action.fieldErrors.client_daily_rate}
        hint="What clients pay. The partner never sees it."
      />
      <TextField
        label="Mileage now (km)"
        icon={Gauge}
        inputMode="numeric"
        value={mileage}
        onChange={(e) => setMileage(e.target.value.replace(/[^\d]/g, "").slice(0, 7))}
        error={action.fieldErrors.current_mileage}
        hint="As the partner reported it. Correct it if you've checked the car."
      />
      <TextAreaField
        label="Note for the partner"
        rows={2}
        maxLength={500}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Optional, e.g. Bring it in on Monday for photos"
      />
      <p className="text-xs text-ink-subtle">
        The car joins your fleet awaiting activation, with its insurance and documents. Activate it from Fleet when it&apos;s ready for clients.
      </p>
    </FormModal>
  );
}
