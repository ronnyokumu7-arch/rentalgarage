// src/components/driver-profile/DriverActionsBar.tsx
// Call, WhatsApp and the "⋮" menu on a driver's page.
"use client";

import {
  Archive,
  ArrowCounterClockwise,
  ChatCircle,
  CheckCircle,
  Clock,
  LinkSimple,
  Phone,
  Prohibit,
  ShieldCheck,
} from "@phosphor-icons/react";
import ProfileMenu, {
  profileRoundButton as roundButton,
  type ProfileMenuItem as Item,
} from "@/components/my-profile/ProfileMenu";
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

export default function DriverActionsBar({
  driver,
  actions,
  onReview,
}: {
  driver: Driver;
  actions: DriverActions;
  onReview: () => void;
}) {
  const digits = phoneDigits(driver.phone);
  return (
    <div className="flex items-center gap-2">
      {digits && (
        <>
          <a href={`tel:${digits}`} aria-label={`Call ${driver.full_name}`} title="Call" className={roundButton}>
            <Phone size={18} weight="bold" aria-hidden="true" />
          </a>
          <a
            href={`https://wa.me/${digits.replace(/^\+/, "")}`}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`WhatsApp ${driver.full_name}`}
            title="WhatsApp"
            className={roundButton}
          >
            <ChatCircle size={18} weight="bold" aria-hidden="true" />
          </a>
        </>
      )}
      <ProfileMenu label="Driver actions" items={menuItems(driver, actions, onReview)} busy={actions.busy} />
    </div>
  );
}
