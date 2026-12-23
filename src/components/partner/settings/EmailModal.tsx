// src/components/partner/settings/EmailModal.tsx
// Change the sign-in email: confirmed from a link sent to the new address.
"use client";

import { EnvelopeSimple } from "@phosphor-icons/react";
import FormAlert from "@/components/auth/FormAlert";
import PasswordField from "@/components/auth/PasswordField";
import FormModal from "@/components/forms/FormModal";
import TextField from "@/components/forms/TextField";
import { usePartnerEmailChange } from "@/hooks/partner/usePartnerEmailChange";

export default function EmailModal({ currentEmail, onClose }: { currentEmail: string; onClose: () => void }) {
  const form = usePartnerEmailChange(currentEmail);

  if (form.sentMessage) {
    return (
      <FormModal
        open
        onClose={onClose}
        title="Check your new inbox"
        submitLabel="Done"
        submitting={false}
        onSubmit={onClose}
      >
        <FormAlert tone="success">{form.sentMessage}</FormAlert>
        <p className="text-sm text-ink-secondary">
          We also told {currentEmail} about this. If the email doesn&apos;t arrive, check the spam folder or try again.
        </p>
      </FormModal>
    );
  }

  return (
    <FormModal
      open
      onClose={onClose}
      title="Change your sign-in email"
      subtitle="We'll send a link to the new address. Your email only changes once you open it."
      submitLabel="Send link"
      submittingLabel="Sending…"
      submitting={form.submitting}
      submitDisabled={!form.canSubmit}
      error={form.error}
      onSubmit={() => void form.submit()}
    >
      <TextField
        label="New email"
        type="email"
        icon={EnvelopeSimple}
        autoComplete="email"
        placeholder="you@example.com"
        value={form.email}
        onChange={(e) => form.setEmail(e.target.value)}
        error={form.email ? form.emailError || undefined : undefined}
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
