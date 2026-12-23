// src/components/settings/SecuritySettings.tsx
// Your remembered devices: browsers that sign in without a code.
"use client";

import { ShieldCheck } from "@phosphor-icons/react";
import SectionCard from "@/components/ui/SectionCard";
import RememberedDeviceList from "@/components/auth/RememberedDeviceList";
import { useRememberedDevices } from "@/hooks/auth/useRememberedDevices";
import { myDevices } from "@/lib/api/devices";

export default function SecuritySettings() {
  const { devices, loading, removingId, remove } = useRememberedDevices(myDevices);

  return (
    <SectionCard
      title="Remembered devices"
      subtitle="Browsers where you ticked Remember me. They sign in without a code and drop off after 7 days without use. Up to 5."
      icon={ShieldCheck}
    >
      {loading ? (
        <p className="text-sm text-ink-subtle">Loading your devices...</p>
      ) : devices.length === 0 ? (
        <p className="text-sm text-ink-subtle">
          No remembered devices. Tick Remember me when you sign in on your own phone or computer.
        </p>
      ) : (
        <div className="space-y-3">
          <RememberedDeviceList
            devices={devices}
            actionLabel="Remove"
            onAction={(d) => void remove(d.id)}
            busyId={removingId}
          />
          <p className="text-xs text-ink-subtle">
            Removing a device signs it out. Don&apos;t recognise one? Remove it and reset your password.
          </p>
        </div>
      )}
    </SectionCard>
  );
}
