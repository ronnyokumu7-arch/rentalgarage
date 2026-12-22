// src/components/auth/StaffCodeStep.tsx
// Agency sign-in, step 2: the code emailed after the right password. At the
// device limit, the person picks a device to replace (the same code still works).
"use client";

import LoginCodeForm from "@/components/auth/LoginCodeForm";
import DeviceLimitPicker from "@/components/auth/DeviceLimitPicker";
import { useAuth } from "@/context/auth-context";
import { useLoginCodeForm } from "@/hooks/auth/useLoginCodeForm";
import { useDeviceLimit } from "@/hooks/auth/useDeviceLimit";
import type { LoginCodeChallenge } from "@/lib/types";

interface StaffCodeStepProps {
  challenge: LoginCodeChallenge;
  remember: boolean;
  resendCode: () => Promise<void>;
  onStartOver: () => void;
}

export default function StaffCodeStep({ challenge, remember, resendCode, onStartOver }: StaffCodeStepProps) {
  const { verifyCode } = useAuth();
  const devices = useDeviceLimit((code, keep, replaceId) => verifyCode(challenge.challenge, code, keep, replaceId));
  const form = useLoginCodeForm((code) => devices.verify(code, remember), resendCode);

  if (devices.limit) {
    return (
      <DeviceLimitPicker
        limit={devices.limit}
        onReplace={devices.replace}
        onSkip={devices.skip}
        submitting={devices.submitting}
        replacingId={devices.replacingId}
        error={devices.error}
      />
    );
  }

  return (
    <LoginCodeForm
      form={form}
      sentTo={challenge.sent_to}
      expiresInMinutes={challenge.expires_in_minutes}
      onStartOver={onStartOver}
    >
      <p className="text-xs text-ink-subtle">
        {remember
          ? "You chose Remember me: this device will sign in without a code as long as you use it at least once every 7 days."
          : "You'll stay signed in for 12 hours. Tick Remember me next time on your own device to skip this."}
      </p>
    </LoginCodeForm>
  );
}
