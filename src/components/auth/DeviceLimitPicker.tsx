// src/components/auth/DeviceLimitPicker.tsx
// Shown after a right sign-in code when the person already has the most
// remembered devices: replace one, or sign in just this once.
"use client";

import FormAlert from "@/components/auth/FormAlert";
import RememberedDeviceList from "@/components/auth/RememberedDeviceList";
import type { DeviceLimit } from "@/lib/types";

interface DeviceLimitPickerProps {
  limit: DeviceLimit;
  onReplace: (deviceId: number) => void;
  onSkip: () => void;
  submitting: boolean;
  replacingId: number | null;
  error?: string | null;
}

export default function DeviceLimitPicker({
  limit,
  onReplace,
  onSkip,
  submitting,
  replacingId,
  error,
}: DeviceLimitPickerProps) {
  return (
    <div className="space-y-4">
      <FormAlert tone="info">
        You&apos;re already remembered on {limit.max_devices} devices, the most allowed. Remove one to remember this
        device, or sign in just this once.
      </FormAlert>
      <RememberedDeviceList
        devices={limit.devices}
        actionLabel="Remove & use this one"
        onAction={(d) => onReplace(d.id)}
        busyId={submitting ? replacingId : null}
        disabled={submitting}
      />
      {error && <FormAlert tone="error">{error}</FormAlert>}
      <button
        type="button"
        onClick={onSkip}
        disabled={submitting}
        className="w-full rounded-ui border border-surface-border py-2.5 text-sm font-semibold text-ink-secondary hover:bg-surface-hover disabled:opacity-50"
      >
        Sign in without remembering this device
      </button>
    </div>
  );
}
