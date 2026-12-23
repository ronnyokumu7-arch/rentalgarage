// src/components/team-member/TeamMemberActionsBar.tsx
// Call / WhatsApp, and one menu with the admin actions for this account.
"use client";

import { useEffect, useRef, useState } from "react";
import {
  ChatCircle,
  CheckCircle,
  DotsThreeVertical,
  EnvelopeSimple,
  Key,
  Phone,
  Prohibit,
  SignOut,
  type Icon,
} from "@phosphor-icons/react";
import type { TeamMemberActions } from "@/hooks/team-member/useTeamMemberActions";
import type { User } from "@/lib/types";

interface MenuItem {
  icon: Icon;
  label: string;
  onClick: () => void;
  danger?: boolean;
}

const roundButton =
  "flex h-10 w-10 items-center justify-center rounded-ui border border-surface-border bg-surface text-ink-muted transition-colors hover:border-primary hover:bg-primary-subtle hover:text-primary";

export default function TeamMemberActionsBar({
  user,
  actions,
  canManage,
}: {
  user: User;
  actions: TeamMemberActions;
  canManage: boolean;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    const escape = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  const phone = (user.phone_number || "").replace(/[^\d+]/g, "");
  const items: MenuItem[] = canManage
    ? [
        { icon: Key, label: "Send password reset link", onClick: () => void actions.sendResetLink() },
        ...(user.email_verified
          ? []
          : [
              {
                icon: EnvelopeSimple,
                label: "Send verification email",
                onClick: () => void actions.sendVerification(),
              },
            ]),
        { icon: SignOut, label: "Sign out everywhere", onClick: () => actions.confirm("sign-out"), danger: true },
        user.is_suspended
          ? { icon: CheckCircle, label: "Reactivate account", onClick: () => void actions.reactivate() }
          : { icon: Prohibit, label: "Suspend account", onClick: () => actions.confirm("suspend"), danger: true },
      ]
    : [];

  return (
    <div className="flex items-center gap-2">
      {phone && (
        <>
          <a href={`tel:${phone}`} aria-label={`Call ${user.full_name}`} title="Call" className={roundButton}>
            <Phone size={18} aria-hidden="true" />
          </a>
          <a
            href={`https://wa.me/${phone.replace(/^\+/, "")}`}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`WhatsApp ${user.full_name}`}
            title="WhatsApp"
            className={roundButton}
          >
            <ChatCircle size={18} aria-hidden="true" />
          </a>
        </>
      )}
      {items.length > 0 && (
        <div ref={ref} className="relative">
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label="Account actions"
            aria-haspopup="menu"
            aria-expanded={open}
            disabled={actions.busy}
            className={`${roundButton} disabled:opacity-50`}
          >
            <DotsThreeVertical size={18} weight="bold" aria-hidden="true" />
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
                    onClick={() => {
                      setOpen(false);
                      item.onClick();
                    }}
                    className={`flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm font-medium transition-colors hover:bg-surface-hover ${
                      item.danger ? "text-danger-text" : "text-ink-primary"
                    }`}
                  >
                    <item.icon size={16} aria-hidden="true" />
                    {item.label}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
