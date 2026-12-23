// src/hooks/team-member/useTeamMemberEdit.ts
// An admin editing a team member: contact details, and promoting or moving them
// (role → department → job title), optionally with that job's permissions.
"use client";

import { useState } from "react";
import { useFormSubmission } from "@/hooks/useFormSubmission";
import type { PermissionCatalog } from "@/hooks/team-member/usePermissionCatalog";
import { teamMembersApi } from "@/lib/api/teamMembers";
import type { UserUpdatePayload } from "@/lib/api/users";
import { ADMIN_DEPARTMENT, titlesFor, type TeamRole } from "@/lib/team/jobTitles";
import type { User } from "@/lib/types";

export interface PermissionOffer {
  /** What the checkbox says, e.g. "Give them the Fleet Manager permissions (6)". */
  label: string;
  keys: string[];
  /** Demoting an admin: their full access must not carry over, so this always applies. */
  required?: boolean;
}

/** What a demoted admin starts with when their new job has no permission set (same as a new staff member). */
const STAFF_DEFAULT = ["view_dashboard", "view_bookings", "view_clients"];

export function useTeamMemberEdit(
  user: User,
  catalog: PermissionCatalog,
  canChangeRole: boolean,
  onSaved: (u: User) => void
) {
  const submission = useFormSubmission();
  const startRole: TeamRole = user.role === "tenant_admin" ? "tenant_admin" : "tenant_staff";
  const [fullName, setFullName] = useState(user.full_name ?? "");
  const [email, setEmail] = useState(user.email ?? "");
  const [phone, setPhone] = useState(user.phone_number ?? "");
  const [role, setRoleState] = useState<TeamRole>(startRole);
  const [department, setDepartmentState] = useState(startRole === "tenant_admin" ? "" : (user.department ?? ""));
  const [jobTitle, setJobTitle] = useState(user.job_title ?? "");
  const [applyPermissions, setApplyPermissions] = useState(true);

  // Older records may hold a title that's no longer on the list: keep it selectable.
  const listed = titlesFor(role, department);
  const titles = jobTitle && !listed.includes(jobTitle) ? [jobTitle, ...listed] : listed;
  const setRole = (next: TeamRole) => {
    setRoleState(next);
    setDepartmentState("");
    setJobTitle("");
  };
  const setDepartment = (next: string) => {
    setDepartmentState(next);
    setJobTitle("");
  };

  const jobChanged =
    role !== startRole ||
    jobTitle !== (user.job_title ?? "") ||
    (role === "tenant_staff" && department !== (user.department ?? ""));

  // When the job changes, offer that job's permissions (otherwise they keep their old ones).
  let offer: PermissionOffer | null = null;
  let noTemplate = false;
  const demoting = startRole === "tenant_admin" && role === "tenant_staff";
  if (demoting && jobTitle) {
    const template = catalog.templateFor(jobTitle);
    offer = template
      ? {
          label: `They get the ${jobTitle} permissions (${template.permissions.length})`,
          keys: template.permissions,
          required: true,
        }
      : {
          label: "They start with standard staff access: dashboard, bookings and clients",
          keys: STAFF_DEFAULT,
          required: true,
        };
  } else if (jobChanged && jobTitle) {
    if (role === "tenant_admin" && catalog.allKeys.length) {
      offer = { label: "Give them full admin access", keys: catalog.allKeys };
    } else {
      const template = catalog.templateFor(jobTitle);
      if (template)
        offer = {
          label: `Give them the ${jobTitle} permissions (${template.permissions.length})`,
          keys: template.permissions,
        };
      else noTemplate = true;
    }
  }

  const staffComplete = role === "tenant_admin" || (Boolean(department) && Boolean(jobTitle));
  const changed =
    jobChanged ||
    fullName.trim() !== (user.full_name ?? "") ||
    email.trim().toLowerCase() !== (user.email ?? "").toLowerCase() ||
    phone.trim() !== (user.phone_number ?? "");
  const canSave = changed && Boolean(fullName.trim()) && Boolean(email.trim()) && staffComplete;

  const save = () =>
    void submission.run(async () => {
      const payload: UserUpdatePayload = {
        full_name: fullName.trim(),
        phone_number: phone.trim() || null,
      };
      if (email.trim().toLowerCase() !== (user.email ?? "").toLowerCase()) {
        payload.email = email.trim();
        payload.email_verified = false;
      }
      if (jobChanged) {
        if (canChangeRole && role !== startRole) payload.role = role;
        payload.department = role === "tenant_admin" ? ADMIN_DEPARTMENT : department;
        payload.job_title = jobTitle || null;
        if (offer && (offer.required || applyPermissions)) payload.permissions = offer.keys;
      }
      onSaved(await teamMembersApi.update(user.id, payload));
    });

  return {
    ...submission,
    fullName,
    setFullName,
    email,
    setEmail,
    phone,
    setPhone,
    role,
    setRole,
    department,
    setDepartment,
    jobTitle,
    setJobTitle,
    titles,
    offer,
    noTemplate,
    applyPermissions,
    setApplyPermissions,
    canSave,
    save,
  };
}

export type TeamMemberEdit = ReturnType<typeof useTeamMemberEdit>;
