// src/components/agency-partners/dialogs/RecordPayoutModal.tsx
// Record money the agency has already sent the partner. Goes to the current cycle.
"use client";

import { useState } from "react";
import { Hash, Money } from "@phosphor-icons/react";
import FormModal from "@/components/forms/FormModal";
import SelectField from "@/components/forms/SelectField";
import TextAreaField from "@/components/forms/TextAreaField";
import TextField from "@/components/forms/TextField";
import { usePartnerAction } from "@/hooks/agency-partners/usePartnerAction";
import { agencyPartnersApi } from "@/lib/api/agencyPartners";
import { PAYOUT_METHODS, money, parseAmount } from "@/lib/agency-partners/format";
import type { PartnerDetail, PayoutMethod } from "@/lib/agency-partners/types";

export default function RecordPayoutModal({ detail, onClose }: { detail: PartnerDetail; onClose: () => void }) {
  const { partner, statement } = detail;
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<PayoutMethod>("mpesa");
  const [reference, setReference] = useState("");
  const [note, setNote] = useState("");
  const action = usePartnerAction(partner.id);

  const parsed = parseAmount(amount);
  const needsReference = PAYOUT_METHODS.find((m) => m.value === method)?.needsReference ?? false;
  const owed = statement ? Number(statement.expected_payout) : 0;
  const over = parsed !== null && statement !== null && Number(parsed) > owed;

  const submit = async () => {
    if (!parsed) return;
    const ok = await action.submit(() =>
      agencyPartnersApi.recordPayout(partner.id, {
        amount: parsed,
        method,
        reference: reference.trim() || undefined,
        note: note.trim() || undefined,
      })
    );
    if (ok) onClose();
  };

  return (
    <FormModal
      open
      onClose={onClose}
      title="Record a payout"
      subtitle={statement ? `Expected this cycle: ${money(statement.expected_payout)}` : partner.full_name}
      submitLabel="Record payout"
      submittingLabel="Recording…"
      submitting={action.submitting}
      error={action.error}
      submitDisabled={!parsed || (needsReference && !reference.trim())}
      onSubmit={submit}
    >
      <p className="text-sm text-ink-secondary">
        Record money you&apos;ve already sent. This doesn&apos;t send money. It can&apos;t be edited later, only
        reversed.
      </p>
      <TextField
        label="Amount paid (KES)"
        icon={Money}
        required
        autoFocus
        inputMode="decimal"
        autoComplete="off"
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
        error={action.fieldErrors.amount}
        hint={
          over ? "That's more than this cycle's expected payout. The extra is carried into the next cycle." : undefined
        }
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField
          label="Paid by"
          required
          options={PAYOUT_METHODS.map((m) => ({ value: m.value, label: m.label }))}
          value={method}
          onChange={(e) => setMethod(e.target.value as PayoutMethod)}
          error={action.fieldErrors.method}
        />
        <TextField
          label={needsReference ? "Transaction code" : "Reference"}
          icon={Hash}
          required={needsReference}
          autoComplete="off"
          value={reference}
          onChange={(e) => setReference(e.target.value)}
          error={action.fieldErrors.reference}
          hint={needsReference ? "The M-Pesa or bank transaction code." : "Optional."}
        />
      </div>
      <TextAreaField
        label="Note"
        maxLength={500}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        error={action.fieldErrors.note}
        hint="Optional."
      />
    </FormModal>
  );
}
