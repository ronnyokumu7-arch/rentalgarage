// src/components/partner/settings/ChangePasswordCard.tsx
"use client";

import { Password } from "@phosphor-icons/react";
import PortalCard from "@/components/partner/shared/PortalCard";
import PasswordField from "@/components/auth/PasswordField";
import NewPasswordFields from "@/components/auth/NewPasswordFields";
import FormAlert from "@/components/auth/FormAlert";
import SubmitButton from "@/components/auth/SubmitButton";
import { usePartnerChangePassword } from "@/hooks/partner/usePartnerChangePassword";

export default function ChangePasswordCard() {
  const form = usePartnerChangePassword();

  return (
    <PortalCard
      icon={Password}
      title="Password"
      description="Changing it signs you out on every other device."
    >
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-5">
        <form onSubmit={form.onSubmit} className="space-y-4 lg:col-span-3">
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
              Password changed. Other devices have been signed out and
              we&apos;ve emailed you a confirmation.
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
        <aside className="space-y-3 rounded-2xl bg-surface-sunken p-5 text-sm text-ink-secondary lg:col-span-2 lg:self-start">
          <p className="font-semibold text-ink-primary">
            Keep your account safe
          </p>
          <ul className="list-disc space-y-2 pl-4 text-ink-muted">
            <li>Use a password you don&apos;t use anywhere else.</li>
            <li>
              Never share it, not even with your agency. They will never ask for
              it.
            </li>
            <li>
              If something looks wrong, change it here and tell your agency.
            </li>
          </ul>
        </aside>
      </div>
    </PortalCard>
  );
}
