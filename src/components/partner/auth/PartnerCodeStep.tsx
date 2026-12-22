// src/components/partner/auth/PartnerCodeStep.tsx
"use client";

import { ShieldCheck } from "@phosphor-icons/react";
import AuthTextField from "@/components/auth/AuthTextField";
import FormAlert from "@/components/auth/FormAlert";
import SubmitButton from "@/components/auth/SubmitButton";
import { usePartnerCodeForm } from "@/hooks/partner/usePartnerCodeForm";
import type { PartnerCodeChallenge } from "@/lib/partner/types";

interface PartnerCodeStepProps {
  challenge: PartnerCodeChallenge;
  resendCode: () => Promise<void>;
  onStartOver: () => void;
  redirectTo?: string | null;
}

export default function PartnerCodeStep({ challenge, resendCode, onStartOver, redirectTo }: PartnerCodeStepProps) {
  const form = usePartnerCodeForm(challenge, resendCode, redirectTo);

  return (
    <form onSubmit={form.onSubmit} className="space-y-4">
      <FormAlert tone="info">
        We emailed a 6-digit code to <strong>{challenge.sent_to}</strong>. It expires in{" "}
        {challenge.expires_in_minutes} minutes.
      </FormAlert>

      <AuthTextField
        label="Sign-in code"
        icon={ShieldCheck}
        value={form.code}
        onChange={(e) => form.onCodeChange(e.target.value)}
        placeholder="123456"
        inputMode="numeric"
        autoComplete="one-time-code"
        autoFocus
        maxLength={7}
        required
      />

      <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-surface-border bg-surface-hover px-4 py-3">
        <input
          type="checkbox"
          checked={form.remember}
          onChange={(e) => form.setRemember(e.target.checked)}
          className="mt-0.5 h-4 w-4 shrink-0 accent-primary"
        />
        <span className="text-sm text-ink-secondary">
          Remember this device for 30 days
          <span className="block text-xs text-ink-subtle">
            You won&apos;t need a code here until then. Only tick this on your own device.
          </span>
        </span>
      </label>

      {form.error && <FormAlert tone="error">{form.error}</FormAlert>}
      {form.resent && !form.error && <FormAlert tone="success">A new code is on its way. Use the latest email.</FormAlert>}

      <SubmitButton loading={form.submitting} loadingLabel="Checking..." disabled={!form.ready}>
        Verify and Sign In
      </SubmitButton>

      <div className="flex items-center justify-between text-xs">
        <button
          type="button"
          onClick={() => void form.onResend()}
          disabled={form.resending}
          className="font-semibold text-primary hover:underline disabled:opacity-50"
        >
          {form.resending ? "Sending..." : "Send a new code"}
        </button>
        <button type="button" onClick={onStartOver} className="font-semibold text-ink-muted hover:underline">
          Use a different account
        </button>
      </div>
    </form>
  );
}
