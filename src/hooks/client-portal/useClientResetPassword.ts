// src/hooks/client-portal/useClientResetPassword.ts
// Reset with the emailed link. Success signs the client out everywhere,
// so they sign in again with the new password (and a code).
"use client";

import { useState, type FormEvent } from "react";
import { useFormSubmission } from "@/hooks/useFormSubmission";
import { useNewPasswordFields } from "@/hooks/partner/useNewPasswordFields";
import { clientPortalLoginApi } from "@/lib/api/clientPortalLogin";

export function useClientResetPassword(email: string, token: string) {
  const fields = useNewPasswordFields();
  const submission = useFormSubmission();
  const [doneMessage, setDoneMessage] = useState<string | null>(null);
  const linkIsComplete = Boolean(email && token);

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!linkIsComplete || !fields.isValid) return;
    void submission.run(async () => {
      const notice = await clientPortalLoginApi.resetPassword(email, token, fields.password);
      fields.reset();
      setDoneMessage(notice.message);
    });
  };

  return { ...fields, ...submission, linkIsComplete, doneMessage, onSubmit };
}
