// src/components/agency-partners/dialogs/ChangeRateModal.tsx
// New partner rate from now on. Days already earned keep the old rate.
// Under a signed contract the new rate is only proposed: it applies once the partner signs an add-on.
"use client";

import { useState } from "react";
import FormModal from "@/components/forms/FormModal";
import RateField from "@/components/agency-partners/dialogs/RateField";
import { usePartnerAction } from "@/hooks/agency-partners/usePartnerAction";
import { usePartnerContracts } from "@/hooks/agency-partners/usePartnerContracts";
import { agencyPartnersApi } from "@/lib/api/agencyPartners";
import { money, parseAmount } from "@/lib/agency-partners/format";
import type { AgencyPartner, AssignedVehicle } from "@/lib/agency-partners/types";
import { signedContract } from "@/lib/partner-contract/format";

interface ChangeRateModalProps {
  partner: AgencyPartner;
  vehicle: AssignedVehicle;
  live: boolean;
  onClose: () => void;
}

export default function ChangeRateModal({ partner, vehicle, live, onClose }: ChangeRateModalProps) {
  const [rate, setRate] = useState("");
  const action = usePartnerAction(partner.id);
  const { contracts } = usePartnerContracts(partner.id);
  // A car already in the signed contract: its new rate waits for an add-on.
  const proposing = live && !vehicle.waiting_for_contract && signedContract(contracts) !== null;
  const proposed = vehicle.proposed_daily_rate;
  const amount = parseAmount(rate);
  const unchanged =
    amount !== null && Number(amount) === Number(proposing && proposed ? proposed : vehicle.daily_rate);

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
      title={proposing ? "Propose a new daily rate" : "Change daily rate"}
      subtitle={`${vehicle.plate_number} · now ${money(vehicle.daily_rate)} a day${proposed ? ` · ${money(proposed)} proposed` : ""}`}
      submitLabel={proposing ? "Propose rate" : "Change rate"}
      submitting={action.submitting}
      error={action.error}
      submitDisabled={!amount || unchanged}
      onSubmit={submit}
    >
      <RateField value={rate} onChange={setRate} error={action.fieldErrors.daily_rate} autoFocus />
      <p className="text-xs text-ink-subtle">
        {proposing
          ? `${partner.full_name} signs the new rate in an add-on. Until then the car keeps earning ${money(vehicle.daily_rate)} a day.${
              proposed ? ` Enter ${money(vehicle.daily_rate)} to withdraw the proposed rate.` : ""
            }`
          : "Applies to trips that start from now on. A trip already running keeps the rate it started with."}
      </p>
    </FormModal>
  );
}
