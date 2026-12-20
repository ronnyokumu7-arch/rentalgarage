// src/components/agency-partners/dialogs/ActivateAgreementModal.tsx
// The agency makes the partnership live. Its start date sets the monthly payday.
"use client";

import { useState } from "react";
import { CalendarBlank } from "@phosphor-icons/react";
import FormAlert from "@/components/auth/FormAlert";
import FormModal from "@/components/forms/FormModal";
import TextAreaField from "@/components/forms/TextAreaField";
import TextField from "@/components/forms/TextField";
import { usePartnerAction } from "@/hooks/agency-partners/usePartnerAction";
import { agencyPartnersApi } from "@/lib/api/agencyPartners";
import { addDays, firstPayday, formatDay, paydayText, todayInNairobi } from "@/lib/agency-partners/format";
import type { AgencyPartner } from "@/lib/agency-partners/types";

export default function ActivateAgreementModal({ partner, onClose }: { partner: AgencyPartner; onClose: () => void }) {
  const today = todayInNairobi();
  const [startsOn, setStartsOn] = useState(today);
  const [notes, setNotes] = useState("");
  const action = usePartnerAction(partner.id);
  const validDate = /^\d{4}-\d{2}-\d{2}$/.test(startsOn);

  const submit = async () => {
    const ok = await action.submit(() =>
      agencyPartnersApi.activateAgreement(partner.id, { starts_on: startsOn, notes: notes.trim() || undefined }),
    );
    if (ok) onClose();
  };

  return (
    <FormModal
      open
      onClose={onClose}
      title="Activate agreement"
      subtitle={partner.full_name}
      submitLabel="Activate"
      submittingLabel="Activating…"
      submitting={action.submitting}
      error={action.error}
      submitDisabled={!validDate}
      onSubmit={submit}
    >
      <TextField
        label="Agreement starts on"
        type="date"
        icon={CalendarBlank}
        required
        min={addDays(today, -365)}
        max={addDays(today, 90)}
        value={startsOn}
        onChange={(e) => setStartsOn(e.target.value)}
        error={action.fieldErrors.starts_on}
        hint="The day the signed agreement takes effect."
      />
      {validDate && (
        <FormAlert tone="info">
          Payday: <span className="font-semibold">{paydayText(startsOn, null)}</span>, starting{" "}
          {formatDay(firstPayday(startsOn))}. Each month&apos;s earnings are settled on that day.
        </FormAlert>
      )}
      <TextAreaField
        label="Notes"
        maxLength={2000}
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        error={action.fieldErrors.notes}
        hint="Optional. Internal notes for your team."
      />
    </FormModal>
  );
}
