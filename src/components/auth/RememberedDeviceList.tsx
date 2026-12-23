// src/components/auth/RememberedDeviceList.tsx
// A list of remembered devices with one action per row (remove / replace).
"use client";

import { formatDistanceToNow } from "date-fns";
import { DeviceMobile, Desktop } from "@phosphor-icons/react";
import type { RememberedDevice } from "@/lib/types";
import StatusBadge from "@/components/ui/StatusBadge";

interface RememberedDeviceListProps {
  devices: RememberedDevice[];
  actionLabel: string;
  onAction: (device: RememberedDevice) => void;
  busyId?: number | null;
  disabled?: boolean;
}

const isPhone = (label: string) => /iPhone|iPad|Android/.test(label);

export default function RememberedDeviceList({
  devices,
  actionLabel,
  onAction,
  busyId,
  disabled,
}: RememberedDeviceListProps) {
  return (
    <ul className="divide-y divide-surface-border rounded-ui border border-surface-border">
      {devices.map((device) => {
        const Icon = isPhone(device.label) ? DeviceMobile : Desktop;
        return (
          <li key={device.id} className="flex items-center gap-3 px-4 py-3">
            <Icon size={22} className="shrink-0 text-ink-muted" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-ink-primary">
                {device.label}
                {device.is_current && <StatusBadge label="This device" tone="success" size="sm" className="ml-2" />}
              </p>
              <p className="text-xs text-ink-subtle">
                Last used {formatDistanceToNow(new Date(device.last_used_at), { addSuffix: true })}
                {device.last_ip ? ` · ${device.last_ip}` : ""}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onAction(device)}
              disabled={disabled || busyId === device.id}
              className="shrink-0 text-xs font-semibold text-danger hover:underline disabled:opacity-50"
            >
              {busyId === device.id ? "Removing..." : actionLabel}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
