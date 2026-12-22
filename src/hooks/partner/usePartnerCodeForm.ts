// src/hooks/partner/usePartnerCodeForm.ts
"use client";

import { useState, type FormEvent } from "react";
import { usePartnerAuth } from "@/context/PartnerAuthProvider";
import { useFormSubmission } from "@/hooks/useFormSubmission";
import type { PartnerCodeChallenge } from "@/lib/partner/types";

/** Step 2 of signing in: the 6-digit code from the email, and "Remember me". */
export function usePartnerCodeForm(
  challenge: PartnerCodeChallenge,
  resendCode: () => Promise<void>,
  redirectTo?: string | null,
) {
  const { verifyCode } = usePartnerAuth();
  const [code, setCode] = useState("");
  const [remember, setRemember] = useState(false);
  const [resent, setResent] = useState(false);
  const submission = useFormSubmission();
  const resend = useFormSubmission();

  const digits = code.replace(/\D/g, "");
  const ready = digits.length === 6;

  const onCodeChange = (value: string) => setCode(value.replace(/[^\d ]/g, "").slice(0, 7));

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!ready) return;
    void submission.run(() =>
      verifyCode({ challenge: challenge.challenge, code: digits, remember }, redirectTo ?? undefined),
    );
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
    remember,
    setRemember,
    ready,
    onSubmit,
    onResend,
    resending: resend.submitting,
    resent,
    submitting: submission.submitting,
    error: submission.error ?? resend.error,
  };
}
