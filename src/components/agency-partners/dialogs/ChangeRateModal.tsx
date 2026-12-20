// src/components/agency-partners/dialogs/ChangeRateModal.tsx
// New partner rate from now on. Days already earned keep the old rate.
"use client";

import { useState } from "react";
import FormModal from "@/components/forms/FormModal";
import RateField from "@/components/agency-partners/dialogs/RateField";
import { usePartnerAction } from "@/hooks/agency-partners/usePartnerAction";
import { agencyPartnersApi } from "@/lib/api/agencyPartners";
import { money, parseAmount } from "@/lib/agency-partners/format";
import type { AgencyPartner, AssignedVehicle } from "@/lib/agency-partners/types";

interface ChangeRateModalProps {
  partner: AgencyPartner;
  vehicle: AssignedVehicle;
  onClose: () => void;
}

export default function ChangeRateModal({ partner, vehicle, onClose }: ChangeRateModalProps) {
  const [rate, setRate] = useState("");
  const action = usePartnerAction(partner.id);
  const amount = parseAmount(rate);
  const unchanged = amount !== null && Number(amount) === Number(vehicle.daily_rate);

  const submit = async () => {
    if (!amount) return;
    const ok = await action.submit(() =>
      agencyPartnersApi.changeVehicleRate(partner.id, vehicle.vehicle_id, amount),
    );
    if (ok) onClose();
  };

  return (
    <FormModal
      open
      onClose={onClose}
      title="Change daily rate"
      subtitle={`${vehicle.plate_number} · now ${money(vehicle.daily_rate)} a day`}
      submitLabel="Change rate"
      submitting={action.submitting}
      error={action.error}
      submitDisabled={!amount || unchanged}
      onSubmit={submit}
    >
      <RateField value={rate} onChange={setRate} error={action.fieldErrors.daily_rate} autoFocus />
      <p className="text-xs text-ink-subtle">
        Applies to trips that start from now on. A trip already running keeps the rate it started with.
      </p>
    </FormModal>
  );
}
