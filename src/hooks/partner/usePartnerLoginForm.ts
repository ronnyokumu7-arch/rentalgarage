// src/hooks/partner/usePartnerLoginForm.ts
"use client";

import { useCallback, useState, type FormEvent } from "react";
import { usePartnerAuth } from "@/context/PartnerAuthProvider";
import { useFormSubmission } from "@/hooks/useFormSubmission";
import type { PartnerCodeChallenge } from "@/lib/partner/types";

/** Step 1: email + password. On a device that isn't remembered, this leads to the code step. */
export function usePartnerLoginForm(redirectTo?: string | null) {
  const { login } = usePartnerAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [challenge, setChallenge] = useState<PartnerCodeChallenge | null>(null);
  const submission = useFormSubmission();

  const signIn = useCallback(async () => {
    const next = await login({ email: email.trim(), password }, redirectTo ?? undefined);
    if (next) setChallenge(next);
  }, [email, password, login, redirectTo]);

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    void submission.run(signIn);
  };

  /** Back to the password step, e.g. to use another account. */
  const startOver = () => {
    setChallenge(null);
    setPassword("");
    submission.clearErrors();
  };

  return { email, setEmail, password, setPassword, onSubmit, challenge, resendCode: signIn, startOver, ...submission };
}
