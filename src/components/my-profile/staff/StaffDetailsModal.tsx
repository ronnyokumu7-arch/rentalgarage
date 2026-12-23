// src/components/my-profile/staff/StaffDetailsModal.tsx
// "Edit your details": name and phone saved together; email has its own step.
// Job title and department are shown but set by the agency.
"use client";

import { Briefcase, Phone, User as UserIcon } from "@phosphor-icons/react";
import FormModal from "@/components/forms/FormModal";
import TextField from "@/components/forms/TextField";
import ModalEmailRow from "@/components/my-profile/ModalEmailRow";
import { useStaffDetailsForm } from "@/hooks/my-profile/useStaffDetailsForm";
import type { User } from "@/lib/types";

interface Props {
  user: User;
  onClose: () => void;
  onChangeEmail: () => void;
}

export default function StaffDetailsModal({ user, onClose, onChangeEmail }: Props) {
  const form = useStaffDetailsForm(user, onClose);
  const errors = form.fieldErrors;
  const hasFieldError = Boolean(errors.full_name || errors.phone_number);
  const work = [user.job_title, user.department].filter(Boolean).join(" · ");

  return (
    <FormModal
      open
      onClose={onClose}
      title="Edit your details"
      subtitle="Your team sees these on your profile and on the records you create."
      submitLabel="Save changes"
      submittingLabel="Saving…"
      submitting={form.submitting}
      submitDisabled={!form.canSave}
      error={hasFieldError ? null : form.error}
      onSubmit={form.save}
    >
      <TextField
        label="Full name"
        icon={UserIcon}
        autoComplete="name"
        value={form.fullName}
        onChange={(e) => form.setFullName(e.target.value)}
        error={errors.full_name}
        maxLength={255}
        required
        autoFocus
      />
      <TextField
        label="Phone"
        type="tel"
        icon={Phone}
        inputMode="tel"
        autoComplete="tel"
        placeholder="+254 712 345 678"
        value={form.phone}
        onChange={(e) => form.setPhone(e.target.value)}
        error={errors.phone_number}
        hint="Leave it empty to remove your number."
        maxLength={30}
      />
      <div className="flex items-start gap-3 rounded-ui border border-surface-border p-4">
        <Briefcase size={18} className="mt-0.5 shrink-0 text-ink-muted" aria-hidden="true" />
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Job title</p>
          <p className="text-sm font-semibold text-ink-primary">{work || "Not set"}</p>
          <p className="mt-1 text-xs text-ink-subtle">
            Set by your agency&apos;s owner or admins, because tasks are sent to people by job title.
          </p>
        </div>
      </div>
      <ModalEmailRow
        email={user.email}
        note="You sign in with this. Changing it needs a code sent to the new address."
        onChange={onChangeEmail}
      />
    </FormModal>
  );
}
