// src/components/auth/StaffCodeStep.tsx
// Agency sign-in, step 2: the code emailed after the right password. At the
// device limit, the person picks a device to replace (the same code still works).
"use client";

import { useRef, useState } from "react";
import LoginCodeForm from "@/components/auth/LoginCodeForm";
import FormAlert from "@/components/auth/FormAlert";
import RememberedDeviceList from "@/components/auth/RememberedDeviceList";
import { useAuth } from "@/context/auth-context";
import { useLoginCodeForm } from "@/hooks/auth/useLoginCodeForm";
import { useFormSubmission } from "@/hooks/useFormSubmission";
import type { DeviceLimit, LoginCodeChallenge } from "@/lib/types";

interface StaffCodeStepProps {
  challenge: LoginCodeChallenge;
  remember: boolean;
  resendCode: () => Promise<void>;
  onStartOver: () => void;
}

export default function StaffCodeStep({ challenge, remember, resendCode, onStartOver }: StaffCodeStepProps) {
  const { verifyCode } = useAuth();
  const [limit, setLimit] = useState<DeviceLimit | null>(null);
  const [replacingId, setReplacingId] = useState<number | null>(null);
  const lastCode = useRef("");
  const choice = useFormSubmission();

  const form = useLoginCodeForm(async (code) => {
    lastCode.current = code;
    const result = await verifyCode(challenge.challenge, code, remember);
    if (result) setLimit(result);
  }, resendCode);

  const finish = (keep: boolean, replaceId?: number) => {
    setReplacingId(replaceId ?? null);
    void choice.run(async () => {
      const result = await verifyCode(challenge.challenge, lastCode.current, keep, replaceId);
      if (result) setLimit(result);
    });
  };

  if (limit) {
    return (
      <div className="space-y-4">
        <FormAlert tone="info">
          You&apos;re already remembered on {limit.max_devices} devices, the most allowed. Remove one to remember this
          device, or sign in just this once.
        </FormAlert>
        <RememberedDeviceList
          devices={limit.devices}
          actionLabel="Remove & use this one"
          onAction={(d) => finish(true, d.id)}
          busyId={choice.submitting ? replacingId : null}
          disabled={choice.submitting}
        />
        {choice.error && <FormAlert tone="error">{choice.error}</FormAlert>}
        <button
          type="button"
          onClick={() => finish(false)}
          disabled={choice.submitting}
          className="w-full rounded-lg border border-surface-border py-2.5 text-sm font-semibold text-ink-secondary hover:bg-surface-hover disabled:opacity-50"
        >
          Sign in without remembering this device
        </button>
      </div>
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
