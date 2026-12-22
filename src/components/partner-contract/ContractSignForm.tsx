// src/components/partner-contract/ContractSignForm.tsx
// Sign a contract: a drawn signature and an explicit "I agree". The name is the signed-in account's.
"use client";

import { ArrowCounterClockwise, PenNib, UserCircle } from "@phosphor-icons/react";
import FormAlert from "@/components/auth/FormAlert";
import SubmitButton from "@/components/auth/SubmitButton";
import SignaturePad from "@/components/public-docs/SignaturePad";
import { useSignForm } from "@/hooks/partner-contract/useSignForm";
import type { ContractSignInput } from "@/lib/partner-contract/types";

interface Props {
  /** Who is signing, from their account. Shown, not editable. */
  signerName: string;
  agreeText: string;
  submitLabel: string;
  submitting: boolean;
  onSign: (input: ContractSignInput) => Promise<unknown>;
}

export default function ContractSignForm({ signerName, agreeText, submitLabel, submitting, onSign }: Props) {
  const form = useSignForm(onSign);
  return (
    <form onSubmit={form.onSubmit} className="space-y-5">
      <div className="flex items-center gap-3 rounded-xl border border-surface-border bg-surface-hover px-4 py-3">
        <UserCircle size={22} weight="duotone" aria-hidden="true" className="shrink-0 text-primary" />
        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-muted">Signing as</p>
          <p className="truncate font-semibold text-ink-primary">{signerName}</p>
        </div>
      </div>
      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-ink-muted">Your signature</span>
          {form.hasSignature && (
            <button
              type="button"
              onClick={form.clear}
              className="inline-flex items-center gap-1 text-xs font-semibold text-ink-muted transition-colors hover:text-primary"
            >
              <ArrowCounterClockwise size={12} weight="bold" aria-hidden="true" />
              Clear
            </button>
          )}
        </div>
        <div className="overflow-hidden rounded-xl border border-surface-border">
          <SignaturePad ref={form.pad} onChange={form.setHasSignature} />
        </div>
        <p className="mt-1.5 text-xs text-ink-subtle">Sign with your finger, a stylus or the mouse.</p>
      </div>
      <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-surface-border bg-surface-hover px-4 py-3">
        <input
          type="checkbox"
          checked={form.agree}
          onChange={(e) => form.setAgree(e.target.checked)}
          className="mt-0.5 h-4 w-4 shrink-0 accent-primary"
        />
        <span className="text-sm text-ink-secondary">{agreeText}</span>
      </label>
      {form.problem && <FormAlert tone="error">{form.problem}</FormAlert>}
      <SubmitButton loading={submitting} loadingLabel="Signing…" disabled={!form.ready}>
        <span className="inline-flex items-center gap-2">
          <PenNib size={16} weight="bold" aria-hidden="true" />
          {submitLabel}
        </span>
      </SubmitButton>
    </form>
  );
}
