// src/components/my-profile/ProfileMenu.tsx
// The "⋮" actions menu in a profile's header. Danger items sit under a divider.
"use client";

import { useEffect, useRef, useState } from "react";
import type { Icon } from "@phosphor-icons/react";
import { DotsThreeVertical } from "@phosphor-icons/react";

export interface ProfileMenuItem {
  icon: Icon;
  label: string;
  onClick: () => void;
  danger?: boolean;
  disabled?: boolean;
}

export const profileRoundButton =
  "flex h-10 w-10 items-center justify-center rounded-ui border border-surface-border bg-surface text-ink-muted transition-colors hover:bg-surface-hover hover:text-primary";

export default function ProfileMenu({
  label,
  items,
  busy,
}: {
  label: string;
  items: ProfileMenuItem[];
  busy?: boolean;
}) {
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

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        className={profileRoundButton}
      >
        <DotsThreeVertical size={20} weight="bold" aria-hidden="true" />
      </button>
      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full z-30 mt-2 w-64 overflow-hidden rounded-ui border border-surface-border bg-surface py-1 shadow-card"
        >
          {items.map((item, i) => (
            <div key={item.label}>
              {item.danger && !items[i - 1]?.danger && <div className="my-1 h-px bg-surface-border" />}
              <button
                type="button"
                role="menuitem"
                disabled={busy || item.disabled}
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
