// src/components/my-profile/staff/EmailChangeModal.tsx
// Change your sign-in email: prove the password, then the code sent to the new inbox.
"use client";

import { EnvelopeSimple, ShieldCheck } from "@phosphor-icons/react";
import FormAlert from "@/components/auth/FormAlert";
import PasswordField from "@/components/auth/PasswordField";
import FormModal from "@/components/forms/FormModal";
import TextField from "@/components/forms/TextField";
import { useMyEmailChange } from "@/hooks/my-profile/useMyEmailChange";

export default function EmailChangeModal({ currentEmail, onClose }: { currentEmail: string; onClose: () => void }) {
  const form = useMyEmailChange(currentEmail, onClose);

  if (form.challenge) {
    return (
      <FormModal
        open
        onClose={onClose}
        title="Enter the code"
        subtitle={`We sent a 6-digit code to ${form.challenge.sent_to}. It expires in ${form.challenge.expires_in_minutes} minutes.`}
        submitLabel="Confirm new email"
        submittingLabel="Confirming…"
        submitting={form.submitting}
        submitDisabled={!form.canConfirm}
        error={form.codeError ? null : form.error}
        onSubmit={() => void form.confirm()}
      >
        <TextField
          label="Code"
          icon={ShieldCheck}
          inputMode="numeric"
          autoComplete="one-time-code"
          placeholder="123456"
          value={form.code}
          onChange={(e) => form.setCode(e.target.value)}
          error={form.codeError}
          autoFocus
        />
        {form.resent && !form.error && (
          <FormAlert tone="success">A new code is on its way. Use the latest email.</FormAlert>
        )}
        <p className="text-xs text-ink-muted">
          Once confirmed, every other device is signed out and we tell {currentEmail} about the change.
        </p>
        <div className="flex items-center justify-between text-xs">
          <button
            type="button"
            onClick={() => void form.send(true)}
            disabled={form.submitting}
            className="font-semibold text-primary hover:underline disabled:opacity-50"
          >
            Send a new code
          </button>
          <button type="button" onClick={form.startOver} className="font-semibold text-ink-muted hover:underline">
            Use a different email
          </button>
        </div>
      </FormModal>
    );
  }

  return (
    <FormModal
      open
      onClose={onClose}
      title="Change your sign-in email"
      subtitle="We'll send a code to the new address. Your email only changes once you enter it."
      submitLabel="Send code"
      submittingLabel="Sending…"
      submitting={form.submitting}
      submitDisabled={!form.canSend}
      error={form.passwordError || form.fieldErrors.new_email ? null : form.error}
      onSubmit={() => void form.send()}
    >
      <TextField
        label="New email"
        type="email"
        icon={EnvelopeSimple}
        autoComplete="email"
        placeholder="you@example.com"
        value={form.email}
        onChange={(e) => form.setEmail(e.target.value)}
        error={form.emailError ?? form.fieldErrors.new_email}
        autoFocus
      />
      <PasswordField
        label="Current password"
        value={form.password}
        onChange={(e) => form.setPassword(e.target.value)}
        error={form.passwordError}
        autoComplete="current-password"
        placeholder="To prove it's you"
      />
    </FormModal>
  );
}
