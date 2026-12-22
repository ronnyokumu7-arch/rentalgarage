// src/components/partner/auth/PartnerCodeStep.tsx
"use client";

import LoginCodeForm from "@/components/auth/LoginCodeForm";
import { usePartnerCodeForm } from "@/hooks/partner/usePartnerCodeForm";
import type { PartnerCodeChallenge } from "@/lib/partner/types";

interface PartnerCodeStepProps {
  challenge: PartnerCodeChallenge;
  resendCode: () => Promise<void>;
  onStartOver: () => void;
  redirectTo?: string | null;
}

export default function PartnerCodeStep({ challenge, resendCode, onStartOver, redirectTo }: PartnerCodeStepProps) {
  const { form, remember, setRemember } = usePartnerCodeForm(challenge, resendCode, redirectTo);

  return (
    <LoginCodeForm
      form={form}
      sentTo={challenge.sent_to}
      expiresInMinutes={challenge.expires_in_minutes}
      onStartOver={onStartOver}
    >
      <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-surface-border bg-surface-hover px-4 py-3">
        <input
          type="checkbox"
          checked={remember}
          onChange={(e) => setRemember(e.target.checked)}
          className="mt-0.5 h-4 w-4 shrink-0 accent-primary"
        />
        <span className="text-sm text-ink-secondary">
          Remember this device for 30 days
          <span className="block text-xs text-ink-subtle">
            You won&apos;t need a code here until then. Only tick this on your own device.
          </span>
        </span>
      </label>
    </LoginCodeForm>
  );
}
