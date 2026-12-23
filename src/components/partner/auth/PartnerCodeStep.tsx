// src/components/partner/auth/PartnerCodeStep.tsx
"use client";

import LoginCodeForm from "@/components/auth/LoginCodeForm";
import DeviceLimitPicker from "@/components/auth/DeviceLimitPicker";
import { usePartnerCodeForm } from "@/hooks/partner/usePartnerCodeForm";
import type { PartnerCodeChallenge } from "@/lib/partner/types";

interface PartnerCodeStepProps {
  challenge: PartnerCodeChallenge;
  resendCode: () => Promise<void>;
  onStartOver: () => void;
  redirectTo?: string | null;
}

export default function PartnerCodeStep({ challenge, resendCode, onStartOver, redirectTo }: PartnerCodeStepProps) {
  const { form, remember, setRemember, devices } = usePartnerCodeForm(challenge, resendCode, redirectTo);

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
      <label className="flex cursor-pointer items-start gap-3 rounded-ui border border-surface-border bg-surface-hover px-4 py-3">
        <input
          type="checkbox"
          checked={remember}
          onChange={(e) => setRemember(e.target.checked)}
          className="mt-0.5 h-4 w-4 shrink-0 accent-primary"
        />
        <span className="text-sm text-ink-secondary">
          Remember this device
          <span className="block text-xs text-ink-subtle">
            No code needed here while you use it at least once every 7 days. Otherwise you stay signed in for 12 hours.
            Only tick this on your own device.
          </span>
        </span>
      </label>
    </LoginCodeForm>
  );
}
