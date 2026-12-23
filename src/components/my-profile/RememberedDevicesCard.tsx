// src/components/my-profile/RememberedDevicesCard.tsx
// Your remembered devices, from any account type; each can be removed.
"use client";

import { ShieldCheck } from "@phosphor-icons/react";
import PortalCard from "@/components/partner/shared/PortalCard";
import RememberedDeviceList from "@/components/auth/RememberedDeviceList";
import { useRememberedDevices, type DeviceSource } from "@/hooks/auth/useRememberedDevices";

interface Props {
  /** Must be stable (a module constant). */
  source: DeviceSource;
  /** The words on the sign-in checkbox. */
  checkboxLabel: string;
  /** For an admin viewing someone else's devices. */
  description?: string;
  empty?: string;
  note?: string;
}

export default function RememberedDevicesCard({ source, checkboxLabel, description, empty, note }: Props) {
  const { devices, loading, unavailable, removingId, remove } = useRememberedDevices(source);
  if (unavailable) return null;

  return (
    <div id="devices" className="scroll-mt-24">
      <PortalCard
        icon={ShieldCheck}
        title="Remembered devices"
        description={description ?? "These sign in without a code. Each drops off after 7 days without use. Up to 5."}
      >
        {loading ? (
          <p className="text-sm text-ink-subtle">Loading devices...</p>
        ) : devices.length === 0 ? (
          <p className="text-sm text-ink-subtle">
            {empty ?? (
              <>
                No remembered devices. Tick &ldquo;{checkboxLabel}&rdquo; when you sign in on your own phone or
                computer.
              </>
            )}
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
              {note ?? "Removing a device signs it out. Don't recognise one? Remove it and change your password."}
            </p>
          </div>
        )}
      </PortalCard>
    </div>
  );
}
