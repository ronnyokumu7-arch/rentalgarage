// src/components/my-profile/PasswordCard.tsx
// Change password while signed in (agency staff and partners).
"use client";

import type { FormEvent } from "react";
import { Password } from "@phosphor-icons/react";
import PortalCard from "@/components/partner/shared/PortalCard";
import PasswordField from "@/components/auth/PasswordField";
import NewPasswordFields from "@/components/auth/NewPasswordFields";
import FormAlert from "@/components/auth/FormAlert";
import SubmitButton from "@/components/auth/SubmitButton";

export interface PasswordForm {
  currentPassword: string;
  setCurrentPassword: (value: string) => void;
  password: string;
  setPassword: (value: string) => void;
  confirm: string;
  setConfirm: (value: string) => void;
  mismatch: boolean;
  isValid: boolean;
  submitting: boolean;
  error: string | null;
  fieldErrors: Record<string, string>;
  changed: boolean;
  onSubmit: (event: FormEvent) => void;
}

interface PasswordCardProps {
  form: PasswordForm;
  /** Who will never ask for it, e.g. "your agency" or "your team". */
  neverAsks: string;
  /** Card subtitle; defaults to the staff/partner wording. */
  description?: string;
  /** Shown after a successful change; defaults to the staff/partner wording. */
  successText?: string;
}

const DEFAULT_DESCRIPTION = "Changing it signs you out on every other device.";
const DEFAULT_SUCCESS = "Password changed. Other devices have been signed out and we've emailed you a confirmation.";

export default function PasswordCard({
  form,
  neverAsks,
  description = DEFAULT_DESCRIPTION,
  successText = DEFAULT_SUCCESS,
}: PasswordCardProps) {
  return (
    <div id="password" className="scroll-mt-24">
      <PortalCard icon={Password} title="Password" description={description}>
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
            {form.changed && <FormAlert tone="success">{successText}</FormAlert>}

            <SubmitButton
              loading={form.submitting}
              loadingLabel="Updating..."
              disabled={!form.currentPassword || !form.isValid}
            >
              Change Password
            </SubmitButton>
          </form>
          <aside className="space-y-3 rounded-ui bg-surface-sunken p-5 text-sm text-ink-secondary lg:col-span-2 lg:self-start">
            <p className="font-semibold text-ink-primary">Keep your account safe</p>
            <ul className="list-disc space-y-2 pl-4 text-ink-muted">
              <li>Use a password you don&apos;t use anywhere else.</li>
              <li>Never share it, not even with {neverAsks}. They will never ask for it.</li>
              <li>If something looks wrong, change it here straight away.</li>
            </ul>
          </aside>
        </div>
      </PortalCard>
    </div>
  );
}
