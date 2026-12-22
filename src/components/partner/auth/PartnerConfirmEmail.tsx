// src/components/partner/auth/PartnerConfirmEmail.tsx
// Confirm a new sign-in email from the link in that inbox. A click is required,
// so mail scanners that open links can't confirm by themselves.
"use client";

import AuthFooterLink from "@/components/auth/AuthFooterLink";
import FormAlert from "@/components/auth/FormAlert";
import SubmitButton from "@/components/auth/SubmitButton";
import InvalidLinkNotice from "@/components/partner/auth/InvalidLinkNotice";
import { usePartnerConfirmEmail } from "@/hooks/partner/usePartnerConfirmEmail";
import { PARTNER_LOGIN_PATH } from "@/lib/partner/routes";

export default function PartnerConfirmEmail() {
  const form = usePartnerConfirmEmail();

  if (form.loading) return null;

  if (!form.linkIsComplete) {
    return (
      <InvalidLinkNotice
        message="This link is incomplete. Open it from your email again, or ask for a new one in Settings."
        action={{ href: PARTNER_LOGIN_PATH, label: "Go to sign in" }}
      />
    );
  }

  if (form.newEmail) {
    return (
      <div className="space-y-4">
        <FormAlert tone="success">
          Done. You now sign in with <strong>{form.newEmail}</strong>. Your password stays the same.
        </FormAlert>
        <div className="text-center text-xs">
          {form.isAuthenticated ? (
            <AuthFooterLink href="/partner/settings" label="Back to your account" />
          ) : (
            <AuthFooterLink href={PARTNER_LOGIN_PATH} label="Sign in" />
          )}
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void form.confirm();
      }}
      className="space-y-4"
    >
      <p className="text-sm text-ink-secondary">Confirm that this is the email you want to sign in with from now on.</p>
      {form.error && <FormAlert tone="error">{form.error}</FormAlert>}
      <SubmitButton loading={form.submitting} loadingLabel="Confirming...">
        Confirm New Email
      </SubmitButton>
    </form>
  );
}
