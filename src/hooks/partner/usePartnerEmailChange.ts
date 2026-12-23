// src/hooks/partner/usePartnerEmailChange.ts
// Ask to move sign-in to a new email: proves the password, then a link goes to the new inbox.
"use client";

import { useState } from "react";
import { partnerAuthApi } from "@/lib/api/partnerAuth";
import { useFormSubmission } from "@/hooks/useFormSubmission";

const looksLikeEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());

export function usePartnerEmailChange(currentEmail: string) {
  const submission = useFormSubmission();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [sentMessage, setSentMessage] = useState<string | null>(null);

  const same = email.trim().toLowerCase() === currentEmail.toLowerCase();
  const emailProblem =
    !email.trim() || looksLikeEmail(email)
      ? same
        ? "That's already the email you sign in with."
        : null
      : "Enter a full email address.";
  const canSubmit = looksLikeEmail(email) && !same && password.length > 0;

  const submit = async () => {
    if (!canSubmit) return;
    let message = "";
    const ok = await submission.run(async () => {
      message = (await partnerAuthApi.requestEmailChange({ email: email.trim(), current_password: password })).message;
    });
    if (ok) {
      setPassword("");
      setSentMessage(message);
    }
  };

  return {
    email,
    setEmail,
    password,
    setPassword,
    emailError: emailProblem ?? submission.fieldErrors.email,
    passwordError: submission.fieldErrors.current_password,
    error: submission.fieldErrors.email || submission.fieldErrors.current_password ? null : submission.error,
    submitting: submission.submitting,
    canSubmit,
    sentMessage,
    submit,
  };
}
