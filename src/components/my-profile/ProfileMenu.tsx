// src/components/my-profile/ProfileMenu.tsx
// The "⋮" actions menu in a profile's header. Danger items sit under a divider.
"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Icon } from "@phosphor-icons/react";
import { CaretLeft, CaretRight, DotsThreeVertical } from "@phosphor-icons/react";

export interface ProfileMenuItem {
  icon: Icon;
  label: string;
  onClick: () => void;
  danger?: boolean;
  disabled?: boolean;
  /** Shown on phones only (the same action has its own button on wider screens). */
  phoneOnly?: boolean;
  /** A second step: picking this item shows these choices in the same menu, with a back row. */
  next?: { prompt: string; items: ProfileMenuItem[] };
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
  /** The item whose second step is showing; null on the first step. */
  const [step, setStep] = useState<ProfileMenuItem | null>(null);
  const shown = step?.next?.items ?? items;
  // Opens down and to the left of the button, unless that would leave the screen
  // (e.g. on a phone, where the button sits near the left edge).
  const [place, setPlace] = useState({ fromLeft: false, up: false });
  const ref = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (!open || !ref.current || !menuRef.current) return;
    const button = ref.current.getBoundingClientRect();
    const menu = menuRef.current.getBoundingClientRect();
    const margin = 8;
    const fromLeft = button.right - menu.width < margin && button.left + menu.width <= window.innerWidth - margin;
    const up = button.bottom + menu.height + margin > window.innerHeight && button.top - menu.height - margin > 0;
    setPlace({ fromLeft, up });
  }, [open, step]);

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
        onClick={() => {
          setPlace({ fromLeft: false, up: false });
          setStep(null);
          setOpen((v) => !v);
        }}
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        className={profileRoundButton}
      >
        <DotsThreeVertical size={20} weight="bold" aria-hidden="true" />
      </button>
      {open && (
        <div
          ref={menuRef}
          role="menu"
          className={`absolute z-30 w-64 ${place.fromLeft ? "left-0" : "right-0"} ${place.up ? "bottom-full mb-2" : "top-full mt-2"} overflow-hidden rounded-ui border border-surface-border bg-surface py-1 shadow-card`}
        >
          {step?.next && (
            <button
              type="button"
              onClick={() => setStep(null)}
              className="flex w-full items-center gap-2 border-b border-surface-border px-4 pb-2.5 pt-1.5 text-left transition-colors hover:bg-surface-hover"
            >
              <CaretLeft size={14} weight="bold" aria-hidden="true" className="shrink-0 text-ink-muted" />
              <span className="min-w-0">
                <span className="block text-xs font-bold text-ink-primary">{step.label}</span>
                <span className="block truncate text-xs text-ink-muted">{step.next.prompt}</span>
              </span>
            </button>
          )}
          {shown.map((item, i) => (
            <div key={item.label} className={item.phoneOnly ? "sm:hidden" : undefined}>
              {item.danger && !shown[i - 1]?.danger && <div className="my-1 h-px bg-surface-border" />}
              <button
                type="button"
                role="menuitem"
                disabled={busy || item.disabled}
                onClick={() => {
                  if (item.next) return setStep(item);
                  setOpen(false);
                  setStep(null);
                  item.onClick();
                }}
                className={`flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm font-medium transition-colors disabled:opacity-50 ${
                  item.danger ? "text-danger-text hover:bg-danger-bg" : "text-ink-primary hover:bg-surface-hover"
                }`}
              >
                <item.icon size={18} aria-hidden="true" className="shrink-0" />
                {item.label}
                {item.next && (
                  <CaretRight size={14} weight="bold" aria-hidden="true" className="ml-auto shrink-0 text-ink-subtle" />
                )}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
