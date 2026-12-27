// src/components/client-profile/ClientActionsBar.tsx
// Call, WhatsApp, New booking and the "⋮" menu on a client's page (the menu also stands alone for phones).
"use client";

import { useEffect, useRef, useState } from "react";
import type { Icon } from "@phosphor-icons/react";
import { Archive, CheckCircle, DotsThreeVertical, LinkSimple, Prohibit, ShieldCheck } from "@phosphor-icons/react";
import { NewBookingButton } from "@/components/bookings/NewBookingButton";
import ContactButtons from "@/components/my-profile/ContactButtons";
import type { ClientActions } from "@/hooks/client-profile/useClientActions";
import { phoneDigits } from "@/lib/client-profile/format";
import type { Client } from "@/lib/types";

interface Item {
  icon: Icon;
  label: string;
  onClick: () => void;
  danger?: boolean;
}

const roundButton =
  "flex h-10 w-10 items-center justify-center rounded-ui border border-surface-border bg-surface text-ink-muted transition-colors hover:bg-surface-hover hover:text-primary";

interface BarProps {
  client: Client;
  actions: ClientActions;
  onReview: () => void;
}

/** The "⋮" menu on its own: verification, portal invite, suspend, archive. */
export function ClientActionsMenu({ client, actions, onReview }: BarProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const suspended = client.status === "suspended";
  const items: Item[] = [
    {
      icon: ShieldCheck,
      label: client.verification_status === "under_review" ? "Review verification" : "Manage verification",
      onClick: onReview,
    },
    ...(client.is_portal_user
      ? []
      : [{ icon: LinkSimple, label: "Invite to the portal", onClick: () => void actions.invite() }]),
    ...(suspended
      ? client.verification_status === "verified"
        ? [{ icon: CheckCircle, label: "Reactivate client", onClick: () => void actions.reactivate() }]
        : []
      : [{ icon: Prohibit, label: "Suspend client", onClick: () => actions.confirm("suspend"), danger: true }]),
    { icon: Archive, label: "Archive client", onClick: () => actions.confirm("archive"), danger: true },
  ];

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Client actions"
        aria-haspopup="menu"
        aria-expanded={open}
        className={roundButton}
      >
        <DotsThreeVertical size={20} weight="bold" aria-hidden="true" />
      </button>
      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full z-30 mt-2 w-60 overflow-hidden rounded-ui border border-surface-border bg-surface py-1 shadow-card"
        >
          {items.map((item, i) => (
            <div key={item.label}>
              {item.danger && !items[i - 1]?.danger && <div className="my-1 h-px bg-surface-border" />}
              <button
                type="button"
                role="menuitem"
                disabled={actions.busy}
                onClick={() => {
                  setOpen(false);
                  item.onClick();
                }}
                className={`flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm font-medium transition-colors disabled:opacity-50 ${
                  item.danger ? "text-danger-text hover:bg-danger-bg" : "text-ink-primary hover:bg-surface-hover"
                }`}
              >
                <item.icon size={18} aria-hidden="true" className="shrink-0" />
                {item.label}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * Call, WhatsApp, New booking and the menu. On phones the menu sits beside the
 * name instead (ClientProfileHero): Call and Text sit left, New booking right.
 */
export default function ClientActionsBar({ client, actions, onReview }: BarProps) {
  const digits = phoneDigits(client.phone);
  const name = [client.first_name, client.last_name].filter(Boolean).join(" ") || client.full_name;
  const suspended = client.status === "suspended";

  // Phones size the buttons to the row (container); from sm up the row sizes to its buttons.
  return (
    <div className="@container sm:[container-type:normal]">
      <div className="flex items-center gap-2 max-sm:gap-1.5">
        {digits && <ContactButtons digits={digits} name={name} fit="container" />}
        {!suspended && !client.is_archived && (
          <div className="ml-auto shrink-0 sm:ml-0">
            <NewBookingButton prefill={{ clientId: client.id }} fullWidth={false} hideCaretOnPhone />
          </div>
        )}
        <div className="hidden sm:block">
          <ClientActionsMenu client={client} actions={actions} onReview={onReview} />
        </div>
      </div>
    </div>
  );
}
