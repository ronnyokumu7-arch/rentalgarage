// src/hooks/auth/useLoginCodeForm.ts
// The emailed 6-digit sign-in code step, shared by every portal's sign-in.
"use client";

import { useState, type FormEvent } from "react";
import { useFormSubmission } from "@/hooks/useFormSubmission";

export function useLoginCodeForm(verify: (code: string) => Promise<void>, resendCode: () => Promise<void>) {
  const [code, setCode] = useState("");
  const [resent, setResent] = useState(false);
  const submission = useFormSubmission();
  const resend = useFormSubmission();

  const digits = code.replace(/\D/g, "");
  const ready = digits.length === 6;

  const onCodeChange = (value: string) => setCode(value.replace(/[^\d ]/g, "").slice(0, 7));

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!ready) return;
    void submission.run(() => verify(digits));
  };

  const onResend = async () => {
    setResent(false);
    submission.clearErrors();
    if (await resend.run(resendCode)) {
      setCode("");
      setResent(true);
    }
  };

  return {
    code,
    onCodeChange,
    ready,
    onSubmit,
    onResend,
    resending: resend.submitting,
    resent,
    submitting: submission.submitting,
    error: submission.error ?? resend.error,
  };
}

export type LoginCodeFormState = ReturnType<typeof useLoginCodeForm>;
