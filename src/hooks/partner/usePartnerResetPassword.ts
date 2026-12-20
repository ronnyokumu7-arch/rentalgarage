// src/hooks/partner/usePartnerResetPassword.ts
// Reset with the emailed link. Success signs the partner out everywhere,
// so they sign in again with the new password.
"use client";

import { useState, type FormEvent } from "react";
import { partnerAuthApi } from "@/lib/api/partnerAuth";
import { clearPartnerTokens } from "@/lib/partner/session";
import { useFormSubmission } from "@/hooks/useFormSubmission";
import { useNewPasswordFields } from "@/hooks/partner/useNewPasswordFields";

export function usePartnerResetPassword(email: string, token: string) {
  const fields = useNewPasswordFields();
  const submission = useFormSubmission();
  const [doneMessage, setDoneMessage] = useState<string | null>(null);
  const linkIsComplete = Boolean(email && token);

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!linkIsComplete || !fields.isValid) return;
    void submission.run(async () => {
      const notice = await partnerAuthApi.resetPassword({ email, token, new_password: fields.password });
      clearPartnerTokens();
      fields.reset();
      setDoneMessage(notice.message);
    });
  };

  return { ...fields, ...submission, linkIsComplete, doneMessage, onSubmit };
}
