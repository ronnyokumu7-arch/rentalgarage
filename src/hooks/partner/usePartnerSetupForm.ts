// src/hooks/partner/usePartnerSetupForm.ts
// Accept an invite: the email and token come from the invite link.
"use client";

import type { FormEvent } from "react";
import { usePartnerAuth } from "@/context/PartnerAuthProvider";
import { useFormSubmission } from "@/hooks/useFormSubmission";
import { useNewPasswordFields } from "@/hooks/partner/useNewPasswordFields";

export function usePartnerSetupForm(email: string, token: string) {
  const { acceptInvite } = usePartnerAuth();
  const fields = useNewPasswordFields();
  const submission = useFormSubmission();
  const linkIsComplete = Boolean(email && token);

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!linkIsComplete || !fields.isValid) return;
    void submission.run(() => acceptInvite({ email, token, password: fields.password }));
  };

  return { ...fields, ...submission, linkIsComplete, onSubmit };
}
