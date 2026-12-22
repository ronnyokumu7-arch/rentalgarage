// src/components/partner/settings/RememberedDevicesCard.tsx
"use client";

import { ShieldCheck } from "@phosphor-icons/react";
import PortalCard from "@/components/partner/shared/PortalCard";
import RememberedDeviceList from "@/components/auth/RememberedDeviceList";
import { useRememberedDevices } from "@/hooks/auth/useRememberedDevices";
import { partnerDevices } from "@/lib/api/partnerDevices";

export default function RememberedDevicesCard() {
  const { devices, loading, removingId, remove } = useRememberedDevices(partnerDevices);

  return (
    <PortalCard
      icon={ShieldCheck}
      title="Remembered devices"
      description="These sign in without a code. Each drops off after 7 days without use. Up to 5."
    >
      {loading ? (
        <p className="text-sm text-ink-subtle">Loading your devices...</p>
      ) : devices.length === 0 ? (
        <p className="text-sm text-ink-subtle">
          No remembered devices. Tick &ldquo;Remember this device&rdquo; when you sign in on your own phone or computer.
        </p>
      ) : (
        <div className="space-y-3">
          <RememberedDeviceList devices={devices} actionLabel="Remove" onAction={(d) => void remove(d.id)} busyId={removingId} />
          <p className="text-xs text-ink-subtle">
            Removing a device signs it out. Don&apos;t recognise one? Remove it and change your password.
          </p>
        </div>
      )}
    </PortalCard>
  );
}
