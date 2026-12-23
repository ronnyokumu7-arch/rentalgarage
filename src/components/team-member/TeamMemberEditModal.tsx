// src/components/team-member/TeamMemberEditModal.tsx
// One window for an admin to edit a team member: contact details, then their
// role → department → job title, with an offer to apply that job's permissions.
"use client";

import { Briefcase, Buildings, EnvelopeSimple, Phone, ShieldStar, User as UserIcon } from "@phosphor-icons/react";
import FormModal from "@/components/forms/FormModal";
import SelectField from "@/components/forms/SelectField";
import TextField from "@/components/forms/TextField";
import type { PermissionCatalog } from "@/hooks/team-member/usePermissionCatalog";
import { useTeamMemberEdit } from "@/hooks/team-member/useTeamMemberEdit";
import { STAFF_DEPARTMENTS, type TeamRole } from "@/lib/team/jobTitles";
import type { User } from "@/lib/types";

interface Props {
  user: User;
  catalog: PermissionCatalog;
  /** False for the agency owner: they always stay an admin. */
  canChangeRole: boolean;
  onClose: () => void;
  onSaved: (u: User) => void;
}

const ROLE_OPTIONS = [
  { value: "tenant_staff", label: "Staff" },
  { value: "tenant_admin", label: "Admin (full access)" },
];
const DEPARTMENT_OPTIONS = Object.keys(STAFF_DEPARTMENTS).map((d) => ({ value: d, label: d }));

export default function TeamMemberEditModal({ user, catalog, canChangeRole, onClose, onSaved }: Props) {
  const form = useTeamMemberEdit(user, catalog, canChangeRole, (u) => {
    onSaved(u);
    onClose();
  });
  const errors = form.fieldErrors;
  const hasFieldError = Object.keys(errors).length > 0;
  const firstName = user.full_name.split(" ")[0];

  return (
    <FormModal
      open
      onClose={onClose}
      title={`Edit ${firstName}'s details`}
      subtitle="Contact details, and their role and job in the team."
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
        value={form.fullName}
        onChange={(e) => form.setFullName(e.target.value)}
        error={errors.full_name}
        maxLength={255}
        required
        autoFocus
      />
      <TextField
        label="Email"
        type="email"
        icon={EnvelopeSimple}
        value={form.email}
        onChange={(e) => form.setEmail(e.target.value)}
        error={errors.email}
        hint="They sign in with this. A new address needs confirming again, and their remembered devices are forgotten."
        required
      />
      <TextField
        label="Phone"
        type="tel"
        icon={Phone}
        inputMode="tel"
        placeholder="+254 712 345 678"
        value={form.phone}
        onChange={(e) => form.setPhone(e.target.value)}
        error={errors.phone_number}
        maxLength={30}
      />

      <div className="space-y-4 rounded-ui border border-surface-border bg-surface-hover p-4">
        <div>
          <p className="text-sm font-semibold text-ink-primary">Role and job</p>
          <p className="mt-0.5 text-xs text-ink-muted">
            Promote, demote or move them. Tasks go to people by job title.
          </p>
        </div>
        {canChangeRole && (
          <SelectField
            label="Role"
            icon={ShieldStar}
            options={ROLE_OPTIONS}
            value={form.role}
            onChange={(e) => form.setRole(e.target.value as TeamRole)}
            error={errors.role}
          />
        )}
        {form.role === "tenant_staff" && (
          <SelectField
            label="Department"
            icon={Buildings}
            options={DEPARTMENT_OPTIONS}
            placeholder="Choose a department"
            value={form.department}
            onChange={(e) => form.setDepartment(e.target.value)}
            error={errors.department}
            required
          />
        )}
        <SelectField
          label="Job title"
          icon={Briefcase}
          options={form.titles.map((t) => ({ value: t, label: t }))}
          placeholder={
            form.role === "tenant_staff" && !form.department ? "Choose a department first" : "Choose a job title"
          }
          value={form.jobTitle}
          onChange={(e) => form.setJobTitle(e.target.value)}
          disabled={form.titles.length === 0}
          error={errors.job_title}
          required={form.role === "tenant_staff"}
        />
        {form.offer?.required && (
          <div className="rounded-ui border border-warning-border bg-warning-bg p-3">
            <p className="text-sm font-semibold text-warning-text">{form.offer.label}</p>
            <p className="mt-0.5 text-xs text-warning-text">
              Admins can do everything, so their admin access is removed when they become staff. You can give them more
              in Settings › Team &amp; Roles.
            </p>
          </div>
        )}
        {form.offer && !form.offer.required && (
          <label className="flex cursor-pointer items-start gap-3 rounded-ui border border-surface-border bg-surface p-3">
            <input
              type="checkbox"
              checked={form.applyPermissions}
              onChange={(e) => form.setApplyPermissions(e.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-primary"
            />
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-ink-primary">{form.offer.label}</span>
              <span className="mt-0.5 block text-xs text-ink-muted">
                {form.applyPermissions
                  ? "Their permissions are replaced with this job's set."
                  : "They keep their current permissions."}
              </span>
            </span>
          </label>
        )}
        {form.noTemplate && (
          <p className="text-xs text-ink-muted">
            There&apos;s no permission set for {form.jobTitle} yet, so their permissions stay as they are. You can set
            one in Settings › Team &amp; Roles.
          </p>
        )}
      </div>
    </FormModal>
  );
}
