// src/components/agency-partners/dialogs/PaperContractModal.tsx
// Keep a contract both sides signed on paper. For a new partnership it also starts it.
// With `addendum`, keeps a signed paper add-on instead: the waiting new cars and rates (and a lease
// renewal, if chosen) apply at once.
"use client";

import { useRef, useState } from "react";
import { CalendarBlank, FileArrowUp, FileText, X } from "@phosphor-icons/react";
import FormAlert from "@/components/auth/FormAlert";
import FormModal from "@/components/forms/FormModal";
import TextField from "@/components/forms/TextField";
import LeaseField from "@/components/agency-partners/shared/LeaseField";
import { renewalFirstDay } from "@/hooks/agency-partners/usePrepareAddendum";
import { usePartnerAction } from "@/hooks/agency-partners/usePartnerAction";
import { MAX_DOCUMENT_BYTES } from "@/hooks/partner/portal/useCarCare";
import { agencyPartnersApi } from "@/lib/api/agencyPartners";
import { addDays, firstPayday, formatDay, paydayText, todayInNairobi } from "@/lib/agency-partners/format";
import type { AgencyPartner } from "@/lib/agency-partners/types";

const FILE_TYPES = "application/pdf,image/jpeg,image/png,image/webp,image/heic,image/heif";

interface Props {
  partner: AgencyPartner;
  live: boolean;
  /** A paper add-on for the waiting new cars and rates, not a contract. */
  addendum?: boolean;
  /** Add-ons: the current lease's last day, to show where a renewal would run to. */
  leaseEndsOn?: string | null;
  onClose: () => void;
}

export default function PaperContractModal({ partner, live, addendum = false, leaseEndsOn = null, onClose }: Props) {
  const today = todayInNairobi();
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [startsOn, setStartsOn] = useState(today);
  // Contracts: the lease written in it (required). Add-ons: a renewal, if the paper has one.
  const [lease, setLease] = useState("");
  const months = Number(lease) || null;
  const [fileError, setFileError] = useState<string | null>(null);
  const action = usePartnerAction(partner.id);
  const validDate = live || /^\d{4}-\d{2}-\d{2}$/.test(startsOn);

  const pick = (next: File | undefined) => {
    if (!next) return;
    if (next.size > MAX_DOCUMENT_BYTES) {
      setFileError("That file is over 10 MB. Please upload a smaller copy.");
      return;
    }
    setFileError(null);
    setFile(next);
  };

  const submit = async () => {
    if (!file) return;
    const ok = await action.submit(() =>
      addendum
        ? agencyPartnersApi.uploadPaperAddendum(partner.id, file, months)
        : agencyPartnersApi.uploadPaperContract(partner.id, file, live ? null : startsOn, months ?? 0)
    );
    if (ok) onClose();
  };

  return (
    <FormModal
      open
      onClose={onClose}
      title={addendum ? "Upload signed paper add-on" : "Upload signed paper copy"}
      subtitle={partner.full_name}
      submitLabel={addendum ? "Save and apply changes" : live ? "Save signed copy" : "Save and start partnership"}
      submittingLabel="Saving…"
      submitting={action.submitting}
      error={action.error}
      submitDisabled={!file || !validDate || (!addendum && !months)}
      onSubmit={submit}
    >
      <p className="text-sm text-ink-secondary">
        {addendum
          ? `A scan or clear photo of the add-on, signed by you and ${partner.full_name}. It must list every new car and new pay term waiting now: they all apply as soon as you save.`
          : `A scan or clear photo of the contract, signed by you and ${partner.full_name}.`}{" "}
        They&apos;ll be able to see it in their partner account.
      </p>
      {file ? (
        <div className="flex items-center gap-3 rounded-ui border border-surface-border bg-surface-hover px-4 py-3">
          <FileText size={20} weight="duotone" aria-hidden="true" className="shrink-0 text-primary" />
          <span className="min-w-0 flex-1 truncate text-sm font-semibold text-ink-primary">{file.name}</span>
          <button
            type="button"
            onClick={() => setFile(null)}
            aria-label="Remove file"
            className="rounded-ui p-1 text-ink-muted transition-colors hover:bg-surface hover:text-ink-primary"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => input.current?.click()}
          className="flex w-full flex-col items-center gap-2 rounded-ui border border-dashed border-surface-border px-4 py-6 text-sm font-semibold text-ink-secondary transition-colors hover:border-primary hover:text-primary"
        >
          <FileArrowUp size={24} aria-hidden="true" />
          Choose the signed {addendum ? "add-on" : "contract"}
          <span className="text-xs font-normal text-ink-subtle">PDF or photo, up to 10 MB</span>
        </button>
      )}
      <input
        ref={input}
        type="file"
        accept={FILE_TYPES}
        className="hidden"
        onChange={(e) => {
          pick(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      {fileError && <FormAlert tone="error">{fileError}</FormAlert>}
      {addendum ? (
        <LeaseField
          label="Lease renewal in this add-on"
          optional
          value={lease}
          onChange={setLease}
          firstDay={renewalFirstDay(leaseEndsOn)}
          error={action.fieldErrors.lease_months}
        />
      ) : (
        <LeaseField
          label="Lease period in the contract"
          value={lease}
          onChange={setLease}
          firstDay={live ? today : validDate ? startsOn : null}
          error={action.fieldErrors.lease_months}
        />
      )}
      {!live && (
        <>
          <TextField
            label="Partnership starts on"
            type="date"
            icon={CalendarBlank}
            required
            min={addDays(today, -365)}
            max={addDays(today, 90)}
            value={startsOn}
            onChange={(e) => setStartsOn(e.target.value)}
            error={action.fieldErrors.starts_on}
            hint="The start date written in the signed contract."
          />
          {validDate && (
            <FormAlert tone="info">
              Payday: <span className="font-semibold">{paydayText(startsOn, null)}</span>, starting{" "}
              {formatDay(firstPayday(startsOn))}.
            </FormAlert>
          )}
        </>
      )}
    </FormModal>
  );
}
