// src/hooks/my-profile/useMyEmailChange.ts
// Agency staff: change the sign-in email in two steps. A code goes to the NEW
// address; nothing changes until it's entered there.
"use client";

import { useState } from "react";
import { useAuth } from "@/context/auth-context";
import { useFormSubmission } from "@/hooks/useFormSubmission";
import { profileApi } from "@/lib/api/profile";
import type { LoginCodeChallenge } from "@/lib/types";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function useMyEmailChange(currentEmail: string, onDone: () => void) {
  const { adoptSession } = useAuth();
  const submission = useFormSubmission();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [challenge, setChallenge] = useState<LoginCodeChallenge | null>(null);
  const [resent, setResent] = useState(false);

  const trimmed = email.trim().toLowerCase();
  const emailError = !trimmed
    ? null
    : !EMAIL_PATTERN.test(trimmed)
      ? "Enter a valid email address"
      : trimmed === currentEmail.toLowerCase()
        ? "That's already your email"
        : null;
  const digits = code.replace(/\D/g, "");
  const canSend = Boolean(trimmed) && !emailError && password.length > 0;
  const canConfirm = digits.length === 6;

  const send = (again = false) =>
    submission.run(async () => {
      setChallenge(await profileApi.startEmailChange(trimmed, password));
      setResent(again);
      setCode("");
    });

  const confirm = () =>
    submission.run(async () => {
      if (!challenge) return;
      adoptSession(await profileApi.confirmEmailChange(challenge.challenge, digits));
      onDone();
    });

  const startOver = () => {
    setChallenge(null);
    setCode("");
    setResent(false);
    submission.clearErrors();
  };

  return {
    ...submission,
    email,
    setEmail,
    emailError,
    password,
    setPassword,
    passwordError: submission.fieldErrors.current_password,
    code,
    setCode: (value: string) => setCode(value.replace(/[^\d\s]/g, "").slice(0, 7)),
    codeError: submission.fieldErrors.code,
    challenge,
    resent,
    canSend,
    canConfirm,
    send,
    confirm,
    startOver,
  };
}
