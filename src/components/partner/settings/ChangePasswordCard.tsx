// src/components/partner/settings/ChangePasswordCard.tsx
"use client";

import { Password } from "@phosphor-icons/react";
import SectionCard from "@/components/ui/SectionCard";
import PasswordField from "@/components/auth/PasswordField";
import NewPasswordFields from "@/components/auth/NewPasswordFields";
import FormAlert from "@/components/auth/FormAlert";
import SubmitButton from "@/components/auth/SubmitButton";
import { usePartnerChangePassword } from "@/hooks/partner/usePartnerChangePassword";

export default function ChangePasswordCard() {
  const form = usePartnerChangePassword();

  return (
    <SectionCard
      title="Password"
      subtitle="Changing it signs you out on every other device"
      icon={Password}
    >
      <form onSubmit={form.onSubmit} className="space-y-4 max-w-md">
        <PasswordField
          label="Current Password"
          value={form.currentPassword}
          onChange={(e) => form.setCurrentPassword(e.target.value)}
          autoComplete="current-password"
          maxLength={128}
          required
          error={form.fieldErrors.current_password}
        />
        <NewPasswordFields
          password={form.password}
          onPasswordChange={form.setPassword}
          confirm={form.confirm}
          onConfirmChange={form.setConfirm}
          mismatch={form.mismatch}
          error={form.fieldErrors.new_password}
        />

        {form.error && <FormAlert tone="error">{form.error}</FormAlert>}
        {form.changed && (
          <FormAlert tone="success">
            Password changed. Other devices have been signed out and we&apos;ve emailed you a confirmation.
          </FormAlert>
        )}

        <SubmitButton
          loading={form.submitting}
          loadingLabel="Updating..."
          disabled={!form.currentPassword || !form.isValid}
        >
          Change Password
        </SubmitButton>
      </form>
    </SectionCard>
  );
}
