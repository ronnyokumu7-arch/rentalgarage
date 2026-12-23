// src/components/agency-partners/dialogs/ChangeRateModal.tsx
// New pay terms for a car from now on: per trip day or monthly, the amount, and (monthly) the
// personal-use price. Days already earned keep the old terms.
// Under a signed contract the new terms are only proposed: they apply once the partner signs an add-on.
"use client";

import FormModal from "@/components/forms/FormModal";
import PayFields from "@/components/agency-partners/dialogs/PayFields";
import { useCarPayForm } from "@/hooks/agency-partners/useCarPayForm";
import { usePartnerAction } from "@/hooks/agency-partners/usePartnerAction";
import { usePartnerContracts } from "@/hooks/agency-partners/usePartnerContracts";
import { agencyPartnersApi } from "@/lib/api/agencyPartners";
import { rateText } from "@/lib/agency-partners/format";
import type { AgencyPartner, AssignedVehicle, RateType } from "@/lib/agency-partners/types";
import { signedContract } from "@/lib/partner-contract/format";

interface ChangeRateModalProps {
  partner: AgencyPartner;
  vehicle: AssignedVehicle;
  live: boolean;
  onClose: () => void;
}

interface Terms {
  rate: string;
  type: RateType;
  /** Only a price the agency set; null = 5% of the monthly pay. */
  personal: string | null;
}

const same = (a: Terms, b: Terms) =>
  Number(a.rate) === Number(b.rate) && a.type === b.type && Number(a.personal ?? 0) === Number(b.personal ?? 0);

export default function ChangeRateModal({ partner, vehicle, live, onClose }: ChangeRateModalProps) {
  const action = usePartnerAction(partner.id);
  const { contracts } = usePartnerContracts(partner.id);
  // A car already in the signed contract: its new terms wait for an add-on.
  const proposing = live && !vehicle.waiting_for_contract && signedContract(contracts) !== null;
  const proposed = vehicle.proposed_daily_rate;
  const signed: Terms = {
    rate: vehicle.daily_rate,
    type: vehicle.rate_type,
    personal: vehicle.personal_rate_set ? vehicle.personal_rate : null,
  };
  const current: Terms =
    proposing && proposed
      ? {
          rate: proposed,
          type: vehicle.proposed_rate_type ?? vehicle.rate_type,
          personal: vehicle.proposed_personal_rate,
        }
      : signed;
  const pay = useCarPayForm({ rate_type: current.type, personal_rate: current.personal });
  const next = pay.payload;
  const unchanged =
    next !== null &&
    same({ rate: next.daily_rate, type: next.rate_type, personal: next.personal_rate ?? null }, current);

  const submit = async () => {
    if (!next) return;
    const ok = await action.submit(() => agencyPartnersApi.changeVehicleRate(partner.id, vehicle.vehicle_id, next));
    if (ok) onClose();
  };

  return (
    <FormModal
      open
      onClose={onClose}
      title={proposing ? "Propose new pay terms" : "Change pay terms"}
      subtitle={`${vehicle.plate_number} · now ${rateText(vehicle.daily_rate, vehicle.rate_type)}${
        proposed ? ` · ${rateText(proposed, vehicle.proposed_rate_type)} proposed` : ""
      }`}
      submitLabel={proposing ? "Propose" : "Change"}
      submitting={action.submitting}
      error={action.error}
      submitDisabled={!next || unchanged}
      onSubmit={submit}
    >
      <PayFields
        form={pay}
        rateError={action.fieldErrors.daily_rate}
        personalError={action.fieldErrors.personal_rate}
        autoFocus
      />
      <p className="text-xs text-ink-subtle">
        {proposing
          ? `${partner.full_name} signs the new terms in an add-on. Until then the car keeps earning ${rateText(vehicle.daily_rate, vehicle.rate_type)}.${
              proposed ? " Enter the car's current terms to withdraw the proposal." : ""
            }`
          : "Applies from now on. Days already earned keep the old terms, and a trip already running keeps the rate it started with."}
      </p>
    </FormModal>
  );
}
