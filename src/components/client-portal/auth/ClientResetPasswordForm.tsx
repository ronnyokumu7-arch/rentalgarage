// src/components/client-portal/auth/ClientResetPasswordForm.tsx
"use client";

import AuthFooterLink from "@/components/auth/AuthFooterLink";
import FormAlert from "@/components/auth/FormAlert";
import NewPasswordFields from "@/components/auth/NewPasswordFields";
import SubmitButton from "@/components/auth/SubmitButton";
import InvalidLinkNotice from "@/components/partner/auth/InvalidLinkNotice";
import { useClientResetPassword } from "@/hooks/client-portal/useClientResetPassword";

export default function ClientResetPasswordForm({ email, token }: { email: string; token: string }) {
  const form = useClientResetPassword(email, token);

  if (!form.linkIsComplete) {
    return (
      <InvalidLinkNotice
        message="This reset link is incomplete. Open the link from your email again, or request a new one."
        action={{ href: "/client/forgot-password", label: "Request a new link" }}
      />
    );
  }

  if (form.doneMessage) {
    return (
      <div className="space-y-4">
        <FormAlert tone="success">{form.doneMessage}</FormAlert>
        <div className="text-center text-xs">
          <AuthFooterLink href="/client/login" label="Sign in" />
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
