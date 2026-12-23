// src/components/agency-partners/dialogs/RecordDeductionModal.tsx
// Take a cost off what the partner is owed this cycle (repairs, servicing…).
"use client";

import { useState } from "react";
import { Money } from "@phosphor-icons/react";
import FormModal from "@/components/forms/FormModal";
import SelectField from "@/components/forms/SelectField";
import TextAreaField from "@/components/forms/TextAreaField";
import TextField from "@/components/forms/TextField";
import { MIN_REASON } from "@/components/agency-partners/dialogs/ReasonModal";
import { usePartnerAction } from "@/hooks/agency-partners/usePartnerAction";
import { agencyPartnersApi } from "@/lib/api/agencyPartners";
import { parseAmount } from "@/lib/agency-partners/format";
import type { PartnerDetail } from "@/lib/agency-partners/types";

export default function RecordDeductionModal({ detail, onClose }: { detail: PartnerDetail; onClose: () => void }) {
  const { partner, vehicles } = detail;
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [vehicleId, setVehicleId] = useState("");
  const action = usePartnerAction(partner.id);
  const parsed = parseAmount(amount);

  const submit = async () => {
    if (!parsed) return;
    const ok = await action.submit(() =>
      agencyPartnersApi.recordDeduction(partner.id, {
        amount: parsed,
        reason: reason.trim(),
        vehicle_id: vehicleId ? Number(vehicleId) : undefined,
      })
    );
    if (ok) onClose();
  };

  return (
    <FormModal
      open
      onClose={onClose}
      title="Record a deduction"
      subtitle={partner.full_name}
      submitLabel="Record deduction"
      submittingLabel="Recording…"
      submitting={action.submitting}
      error={action.error}
      submitDisabled={!parsed || reason.trim().length < MIN_REASON}
      onSubmit={submit}
    >
      <p className="text-sm text-ink-secondary">
        Comes off this cycle&apos;s payout. The partner sees the amount and the reason.
      </p>
      <TextField
        label="Amount (KES)"
        icon={Money}
        required
        autoFocus
        inputMode="decimal"
        autoComplete="off"
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
        error={action.fieldErrors.amount}
      />
      <TextAreaField
        label="Reason"
        required
        maxLength={500}
        placeholder="e.g. Brake pads replaced"
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        error={action.fieldErrors.reason}
      />
      {vehicles.length > 0 && (
        <SelectField
          label="Car"
          options={[
            { value: "", label: "Not for a specific car" },
            ...vehicles.map((v) => ({
              value: String(v.vehicle_id),
              label: `${v.plate_number} · ${v.make} ${v.model}`,
            })),
          ]}
          value={vehicleId}
          onChange={(e) => setVehicleId(e.target.value)}
          error={action.fieldErrors.vehicle_id}
        />
      )}
    </FormModal>
  );
}
