// src/components/agency-partners/dialogs/AssignVehicleModal.tsx
// Hand one of the agency's unowned cars to this partner, paid per trip day or a fixed monthly amount.
"use client";

import { useState } from "react";
import FormAlert from "@/components/auth/FormAlert";
import FormModal from "@/components/forms/FormModal";
import SelectField from "@/components/forms/SelectField";
import PayFields from "@/components/agency-partners/dialogs/PayFields";
import { useAssignableVehicles } from "@/hooks/agency-partners/useAssignableVehicles";
import { useCarPayForm } from "@/hooks/agency-partners/useCarPayForm";
import { usePartnerAction } from "@/hooks/agency-partners/usePartnerAction";
import { agencyPartnersApi } from "@/lib/api/agencyPartners";
import type { AgencyPartner } from "@/lib/agency-partners/types";

export default function AssignVehicleModal({ partner, onClose }: { partner: AgencyPartner; onClose: () => void }) {
  const { vehicles, loading, failed } = useAssignableVehicles(true);
  const [vehicleId, setVehicleId] = useState("");
  const pay = useCarPayForm();
  const action = usePartnerAction(partner.id);

  const options = vehicles.map((v) => ({
    value: String(v.id),
    label: `${v.plate_number} · ${v.year} ${v.make} ${v.model}`,
  }));

  const submit = async () => {
    const terms = pay.payload;
    if (!terms || !vehicleId) return;
    const ok = await action.submit(() =>
      agencyPartnersApi.assignVehicle(partner.id, { vehicle_id: Number(vehicleId), ...terms })
    );
    if (ok) onClose();
  };

  return (
    <FormModal
      open
      onClose={onClose}
      title="Assign a car"
      subtitle={`Add a car owned by ${partner.full_name}. Its past trips and income stay with your agency.`}
      submitLabel="Assign car"
      submitting={action.submitting}
      error={action.error}
      submitDisabled={!vehicleId || !pay.payload}
      onSubmit={submit}
    >
      {failed && <FormAlert tone="error">We couldn&apos;t load your cars. Close this and try again.</FormAlert>}
      {!loading && !failed && vehicles.length === 0 ? (
        <FormAlert tone="info">
          Every car in your fleet already has a partner, or is archived or retired. Add the car to your fleet first.
        </FormAlert>
      ) : (
        <SelectField
          label="Car"
          required
          placeholder={loading ? "Loading cars…" : "Choose a car"}
          disabled={loading}
          options={options}
          value={vehicleId}
          onChange={(e) => setVehicleId(e.target.value)}
          error={action.fieldErrors.vehicle_id}
          hint="Only cars no other partner owns are listed."
        />
      )}
      <PayFields
        form={pay}
        rateError={action.fieldErrors.daily_rate}
        personalError={action.fieldErrors.personal_rate}
      />
    </FormModal>
  );
}
