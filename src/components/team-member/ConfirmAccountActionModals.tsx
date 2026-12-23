// src/components/team-member/ConfirmAccountActionModals.tsx
// The two account actions that need a second look: sign out everywhere, and suspend.
"use client";

import { useState } from "react";
import FormModal from "@/components/forms/FormModal";
import TextAreaField from "@/components/forms/TextAreaField";
import type { TeamMemberActions } from "@/hooks/team-member/useTeamMemberActions";
import type { User } from "@/lib/types";

export default function ConfirmAccountActionModals({ user, actions }: { user: User; actions: TeamMemberActions }) {
  const [reason, setReason] = useState("");
  const close = () => actions.confirm(null);

  if (actions.confirming === "sign-out") {
    return (
      <FormModal
        open
        onClose={close}
        tone="danger"
        title={`Sign ${user.full_name} out everywhere?`}
        subtitle="Use this if a phone or computer was lost, or something looks wrong."
        submitLabel="Sign out everywhere"
        submittingLabel="Signing out…"
        submitting={actions.busy}
        error={actions.error}
        onSubmit={() => void actions.signOutEverywhere()}
      >
        <ul className="list-disc space-y-1.5 pl-5 text-sm text-ink-secondary">
          <li>Every device they&apos;re signed in on is signed out straight away.</li>
          <li>Their remembered devices are forgotten, so their next sign-in needs a code from their email.</li>
          <li>Their password stays the same. To change it too, send them a reset link.</li>
        </ul>
      </FormModal>
    );
  }

  if (actions.confirming === "suspend") {
    return (
      <FormModal
        open
        onClose={close}
        tone="danger"
        title={`Suspend ${user.full_name}?`}
        subtitle="They can't sign in until you reactivate them. Their records stay as they are."
        submitLabel="Suspend account"
        submittingLabel="Suspending…"
        submitting={actions.busy}
        error={actions.error}
        onSubmit={() => void actions.suspend(reason)}
      >
        <TextAreaField
          label="Reason (optional)"
          rows={3}
          maxLength={500}
          placeholder="e.g. On leave until March"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          hint="Only admins see this."
        />
      </FormModal>
    );
  }

  return null;
}
