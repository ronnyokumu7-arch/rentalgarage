// src/components/partner/auth/PartnerResetPasswordForm.tsx
"use client";

import NewPasswordFields from "@/components/auth/NewPasswordFields";
import FormAlert from "@/components/auth/FormAlert";
import SubmitButton from "@/components/auth/SubmitButton";
import AuthFooterLink from "@/components/auth/AuthFooterLink";
import InvalidLinkNotice from "@/components/partner/auth/InvalidLinkNotice";
import { usePartnerResetPassword } from "@/hooks/partner/usePartnerResetPassword";

export default function PartnerResetPasswordForm({ email, token }: { email: string; token: string }) {
  const form = usePartnerResetPassword(email, token);

  if (!form.linkIsComplete) {
    return (
      <InvalidLinkNotice
        message="This reset link is incomplete. Open the link from your email again, or request a new one."
        action={{ href: "/partner/forgot-password", label: "Request a new link" }}
      />
    );
  }

  if (form.doneMessage) {
    return (
      <div className="space-y-4">
        <FormAlert tone="success">{form.doneMessage}</FormAlert>
        <div className="text-center text-xs">
          <AuthFooterLink href="/partner/login" label="Sign in" />
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={form.onSubmit} className="space-y-4">
      <NewPasswordFields
        password={form.password}
        onPasswordChange={form.setPassword}
        confirm={form.confirm}
        onConfirmChange={form.setConfirm}
        mismatch={form.mismatch}
        error={form.fieldErrors.new_password}
      />

      {form.error && <FormAlert tone="error">{form.error}</FormAlert>}

      <SubmitButton loading={form.submitting} loadingLabel="Updating..." disabled={!form.isValid}>
        Set New Password
      </SubmitButton>
    </form>
  );
}
