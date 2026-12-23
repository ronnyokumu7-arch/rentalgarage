// src/components/users/UserDevicesCard.tsx
// Admin view of a team member's remembered devices. Hidden when not allowed
// (the agency owner's devices are managed only by the owner).
"use client";

import { ShieldCheck } from "@phosphor-icons/react";
import SectionCard from "@/components/ui/SectionCard";
import RememberedDeviceList from "@/components/auth/RememberedDeviceList";
import { useMemo } from "react";
import { useRememberedDevices } from "@/hooks/auth/useRememberedDevices";
import { teamMemberDevices } from "@/lib/api/devices";

export default function UserDevicesCard({ userId }: { userId: number }) {
  const { devices, loading, unavailable, removingId, remove } = useRememberedDevices(
    useMemo(() => teamMemberDevices(userId), [userId])
  );

  if (unavailable) return null;

  return (
    <SectionCard title="Remembered devices" subtitle="Removing one signs it out at once." icon={ShieldCheck}>
      {loading ? (
        <p className="text-sm text-ink-subtle">Loading devices...</p>
      ) : devices.length === 0 ? (
        <p className="text-sm text-ink-subtle">No remembered devices. Every sign-in needs an emailed code.</p>
      ) : (
        <RememberedDeviceList
          devices={devices}
          actionLabel="Remove"
          onAction={(d) => void remove(d.id)}
          busyId={removingId}
        />
      )}
    </SectionCard>
  );
}
