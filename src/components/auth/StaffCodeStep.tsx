// src/components/auth/StaffCodeStep.tsx
// Agency sign-in, step 2: the code emailed after the right password.
"use client";

import LoginCodeForm from "@/components/auth/LoginCodeForm";
import { useAuth } from "@/context/auth-context";
import { useLoginCodeForm } from "@/hooks/auth/useLoginCodeForm";
import type { LoginCodeChallenge } from "@/lib/types";

interface StaffCodeStepProps {
  challenge: LoginCodeChallenge;
  remember: boolean;
  resendCode: () => Promise<void>;
  onStartOver: () => void;
}

export default function StaffCodeStep({ challenge, remember, resendCode, onStartOver }: StaffCodeStepProps) {
  const { verifyCode } = useAuth();
  const form = useLoginCodeForm((code) => verifyCode(challenge.challenge, code, remember), resendCode);

  return (
    <LoginCodeForm
      form={form}
      sentTo={challenge.sent_to}
      expiresInMinutes={challenge.expires_in_minutes}
      onStartOver={onStartOver}
    >
      <p className="text-xs text-ink-subtle">
        {remember
          ? "You chose Remember me: this device stays signed in for 30 days and won't need a code until then."
          : "You'll stay signed in for 12 hours. Tick Remember me next time on your own device to skip this."}
      </p>
    </LoginCodeForm>
  );
}
