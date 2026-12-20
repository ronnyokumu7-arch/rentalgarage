// src/components/agency-partners/dialogs/EndAgreementModal.tsx
// Ends the partnership. All cars must be taken back first.
"use client";

import { useState } from "react";
import { CalendarBlank } from "@phosphor-icons/react";
import FormAlert from "@/components/auth/FormAlert";
import FormModal from "@/components/forms/FormModal";
import TextAreaField from "@/components/forms/TextAreaField";
import TextField from "@/components/forms/TextField";
import { usePartnerAction } from "@/hooks/agency-partners/usePartnerAction";
import { agencyPartnersApi } from "@/lib/api/agencyPartners";
import { MIN_REASON } from "@/components/agency-partners/dialogs/ReasonModal";
import { todayInNairobi } from "@/lib/agency-partners/format";
import type { PartnerDetail } from "@/lib/agency-partners/types";

export default function EndAgreementModal({ detail, onClose }: { detail: PartnerDetail; onClose: () => void }) {
  const today = todayInNairobi();
  const [endedOn, setEndedOn] = useState(today);
  const [reason, setReason] = useState("");
  const action = usePartnerAction(detail.partner.id);
  const carsLeft = detail.vehicles.length;
  const startsOn = detail.agreement?.starts_on ?? today;

  const submit = async () => {
    const ok = await action.submit(() =>
      agencyPartnersApi.endAgreement(detail.partner.id, { ended_on: endedOn, reason: reason.trim() }),
    );
    if (ok) onClose();
  };

  return (
    <FormModal
      open
      onClose={onClose}
      title="End agreement"
      subtitle={detail.partner.full_name}
      submitLabel="End agreement"
      tone="danger"
      submitting={action.submitting}
      error={action.error}
      submitDisabled={carsLeft > 0 || reason.trim().length < MIN_REASON || !endedOn}
      onSubmit={submit}
    >
      {carsLeft > 0 ? (
        <FormAlert tone="error">
          Take back {carsLeft === 1 ? "their car" : `all ${carsLeft} cars`} first. An agreement can&apos;t end while the
          partner still has cars with you.
        </FormAlert>
      ) : (
        <p className="text-sm text-ink-secondary">
          Money already earned stays owed. The final cycle closes on the end date, and you can still record payouts
          for it.
        </p>
      )}
      <TextField
        label="Last day"
        type="date"
        icon={CalendarBlank}
        required
        min={startsOn}
        max={today}
        value={endedOn}
        onChange={(e) => setEndedOn(e.target.value)}
        error={action.fieldErrors.ended_on}
      />
      <TextAreaField
        label="Reason"
        required
        maxLength={500}
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        error={action.fieldErrors.reason}
      />
    </FormModal>
  );
}
