// src/components/partner/auth/PartnerSetupForm.tsx
"use client";

import { Envelope } from "@phosphor-icons/react";
import AuthTextField from "@/components/auth/AuthTextField";
import NewPasswordFields from "@/components/auth/NewPasswordFields";
import FormAlert from "@/components/auth/FormAlert";
import SubmitButton from "@/components/auth/SubmitButton";
import InvalidLinkNotice from "@/components/partner/auth/InvalidLinkNotice";
import { usePartnerSetupForm } from "@/hooks/partner/usePartnerSetupForm";

export default function PartnerSetupForm({ email, token }: { email: string; token: string }) {
  const form = usePartnerSetupForm(email, token);

  if (!form.linkIsComplete) {
    return (
      <InvalidLinkNotice
        message="This invite link is incomplete. Open the link from your invite email again, or ask your agency to send a new one."
        action={{ href: "/partner/login", label: "Go to sign in" }}
      />
    );
  }

  return (
    <form onSubmit={form.onSubmit} className="space-y-4">
      <AuthTextField label="Email" icon={Envelope} type="email" value={email} readOnly aria-readonly />
      <NewPasswordFields
        label="Choose a Password"
        password={form.password}
        onPasswordChange={form.setPassword}
        confirm={form.confirm}
        onConfirmChange={form.setConfirm}
        mismatch={form.mismatch}
        error={form.fieldErrors.password}
      />

      {form.error && <FormAlert tone="error">{form.error}</FormAlert>}

      <SubmitButton loading={form.submitting} loadingLabel="Activating..." disabled={!form.isValid}>
        Activate Account
      </SubmitButton>
    </form>
  );
}
