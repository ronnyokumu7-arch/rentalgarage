// src/components/driver-profile/DriverActionsBar.tsx
// Call, WhatsApp and the "⋮" menu on a driver's page (the menu also stands alone
// for phones, where it sits beside the name).
"use client";

import {
  Archive,
  ArrowCounterClockwise,
  CheckCircle,
  Clock,
  LinkSimple,
  Prohibit,
  ShieldCheck,
} from "@phosphor-icons/react";
import ContactButtons from "@/components/my-profile/ContactButtons";
import ProfileMenu, { type ProfileMenuItem as Item } from "@/components/my-profile/ProfileMenu";
import type { DriverActions } from "@/hooks/driver-profile/useDriverActions";
import { phoneDigits } from "@/lib/client-profile/format";
import type { Driver } from "@/lib/types";

function menuItems(d: Driver, actions: DriverActions, onReview: () => void): Item[] {
  if (d.is_archived)
    return [{ icon: ArrowCounterClockwise, label: "Restore driver", onClick: () => void actions.restore() }];
  const verify: Item =
    d.verification_status === "under_review"
      ? { icon: ShieldCheck, label: "Review verification", onClick: onReview }
      : d.verification_status === "verified"
        ? { icon: ShieldCheck, label: "See verification", onClick: onReview }
        : {
            icon: LinkSimple,
            label: d.verification_status === "sent" ? "Send a new verification link" : "Send verification link",
            onClick: () => void actions.sendVerification(),
          };
  const status: Item[] = [];
  if (d.status !== "available" && d.status !== "on_trip")
    status.push({ icon: CheckCircle, label: "Mark as available", onClick: () => void actions.setStatus("available") });
  if (d.status === "available")
    status.push({ icon: Clock, label: "Mark as on leave", onClick: () => void actions.setStatus("on_leave") });
  return [
    verify,
    ...status,
    ...(d.status === "suspended"
      ? []
      : [{ icon: Prohibit, label: "Suspend driver", onClick: () => actions.confirm("suspend"), danger: true }]),
    { icon: Archive, label: "Archive driver", onClick: () => actions.confirm("archive"), danger: true },
  ];
}

interface Props {
  driver: Driver;
  actions: DriverActions;
  onReview: () => void;
}

/** The "⋮" menu on its own. */
export function DriverActionsMenu({ driver, actions, onReview }: Props) {
  return <ProfileMenu label="Driver actions" items={menuItems(driver, actions, onReview)} busy={actions.busy} />;
}

/** Call and Text, plus the menu on wider screens (phones show it beside the name). */
export default function DriverActionsBar({ driver, actions, onReview }: Props) {
  const digits = phoneDigits(driver.phone);
  return (
    <div className="flex items-center gap-2">
      {digits && <ContactButtons digits={digits} name={driver.full_name} />}
      <div className="hidden sm:block">
        <DriverActionsMenu driver={driver} actions={actions} onReview={onReview} />
      </div>
    </div>
  );
}
