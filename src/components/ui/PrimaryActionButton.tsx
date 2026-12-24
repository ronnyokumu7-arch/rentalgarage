// src/components/ui/PrimaryActionButton.tsx
// The page's main "add" action in a table toolbar ("New Booking", "Add Client",
// "Generate Invoice"…). Same 40px height as the search box and filters beside it.
// Two behaviours, one look (ui/Button primary):
//   • onClick: one action, the button does it.
//   • menu: several kinds of thing to add. The button gets a caret behind a thin
//     divider and opens a list (icon, title, one-line description), like Bookings.
//     Esc or a click outside closes it; arrow keys move between options.
//     An option can lead to a second step instead of acting (`next`): the same
//     list swaps to that step's options, with a back row at the top (Team: pick
//     Admin or Operational staff, then Add manually or Invite with a link).
//     The list is drawn on the top layer (portal) and placed from the button, so
//     no card, table or window with overflow-hidden can clip it; it flips above
//     the button when there is no room below and stays inside the screen.
"use client";

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ElementType,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { CaretDown, CaretLeft, CaretRight } from "@phosphor-icons/react/ssr";
import type { Icon } from "@phosphor-icons/react";
import Button from "@/components/ui/Button";
import { FloatingMenuRow, floatingMenuItem } from "@/components/ui/FloatingDock";

export interface PrimaryActionOption {
  id: string;
  label: string;
  description?: string;
  icon: Icon;
  disabled?: boolean;
  /** Shown instead of the description when disabled (e.g. "Coming soon"). */
  disabledReason?: string;
  /** What choosing it does. Not needed when it opens a second step (`next`). */
  onSelect?: () => void;
  /** Choosing it shows these options in the same list, under a back row. */
  next?: { prompt: string; options: PrimaryActionOption[] };
}

interface PrimaryActionButtonProps {
  children: ReactNode;
  icon?: ElementType;
  /** One action. Ignored when `menu` is given. */
  onClick?: () => void;
  /** Several options: the button opens a menu of them. */
  menu?: PrimaryActionOption[];
  disabled?: boolean;
  loading?: boolean;
  /** Stretch to the full width: true always, "phone" only below md. */
  fullWidth?: boolean | "phone";
  title?: string;
  /** Hide the ▾ on phones where the row is tight; the button still opens the menu. */
  hideCaretOnPhone?: boolean;
}

interface PanelPosition {
  top: number;
  left: number;
  width: number;
  maxHeight: number;
}

const GAP = 8; // between button and list, and from the screen edge
const MIN_WIDTH = 288; // 18rem: room for "Weddings & corporate transfers"

const MENU_PANEL =
  "fixed z-[11001] overflow-y-auto overscroll-contain rounded-ui border border-surface-border bg-surface py-1 shadow-[var(--shadow-dropdown)] animate-in fade-in slide-in-from-top-1 animate-duration-150";

export default function PrimaryActionButton({
  children,
  icon,
  onClick,
  menu,
  disabled = false,
  loading = false,
  fullWidth = false,
  title,
  hideCaretOnPhone = false,
}: PrimaryActionButtonProps) {
  const caretPhone = hideCaretOnPhone ? "max-sm:hidden" : "";
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<PanelPosition | null>(null);
  /** The option whose second step is showing; null on the first step. */
  const [step, setStep] = useState<PrimaryActionOption | null>(null);
  const menuId = useId();

  const close = useCallback((refocus = false) => {
    setOpen(false);
    setStep(null);
    if (refocus) buttonRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (!wrapRef.current?.contains(t) && !panelRef.current?.contains(t)) close();
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open, close]);

  // Place the list under the button's right edge (or above it when the screen has
  // no room below), and keep it there while the page scrolls or resizes.
  useLayoutEffect(() => {
    if (!open) {
      setPos(null);
      return;
    }
    const place = () => {
      const r = buttonRef.current?.getBoundingClientRect();
      if (!r) return;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const width = Math.min(Math.max(r.width, MIN_WIDTH), vw - GAP * 2);
      const left = Math.min(Math.max(GAP, r.right - width), vw - width - GAP);
      const below = vh - r.bottom - GAP * 2;
      const above = r.top - GAP * 2;
      const natural = panelRef.current?.scrollHeight ?? 0;
      const flip = natural > below && above > below;
      const maxHeight = Math.max(120, flip ? above : below);
      const height = Math.min(natural || maxHeight, maxHeight);
      setPos({ top: flip ? r.top - GAP - height : r.bottom + GAP, left, width, maxHeight });
    };
    place();
    // A second pass once the list exists, so its real height decides the flip.
    const raf = requestAnimationFrame(place);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open, step]);

  // Focus the first option once the list is placed (and again on each step), so
  // the keyboard can use it at once.
  const placed = pos !== null;
  useEffect(() => {
    if (open && placed)
      panelRef.current
        ?.querySelector<HTMLButtonElement>("[role=menuitem][data-option]:not(:disabled)")
        ?.focus({ preventScroll: true });
  }, [open, placed, step]);

  const onMenuKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const items = [...(panelRef.current?.querySelectorAll<HTMLButtonElement>("[role=menuitem]:not(:disabled)") ?? [])];
    const at = items.indexOf(document.activeElement as HTMLButtonElement);
    if (e.key === "Escape") {
      e.preventDefault();
      close(true);
    } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const next = e.key === "ArrowDown" ? (at + 1) % items.length : (at - 1 + items.length) % items.length;
      items[next]?.focus();
    } else if (e.key === "ArrowLeft" && step) {
      e.preventDefault();
      setStep(null);
    } else if (e.key === "Tab") {
      close();
    }
  };

  if (!menu) {
    return (
      <Button icon={icon} onClick={onClick} disabled={disabled} loading={loading} fullWidth={fullWidth} title={title}>
        {children}
      </Button>
    );
  }

  return (
    <div
      ref={wrapRef}
      className={`relative ${fullWidth === "phone" ? "w-full md:w-auto" : fullWidth ? "w-full" : "w-auto"}`}
      onKeyDown={open ? onMenuKey : undefined}
    >
      <Button
        ref={buttonRef}
        icon={icon}
        disabled={disabled}
        loading={loading}
        fullWidth={fullWidth}
        title={title}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((o) => !o)}
        trailing={
          <>
            <span aria-hidden="true" className={`ml-1 h-4 w-px self-center bg-on-brand/30 ${caretPhone}`} />
            <CaretDown
              size={14}
              weight="bold"
              aria-hidden="true"
              className={`transition-transform duration-150 ${open ? "rotate-180" : ""} ${caretPhone}`}
            />
          </>
        }
      >
        {children}
      </Button>

      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={panelRef}
            id={menuId}
            role="menu"
            className={`${MENU_PANEL} ${pos ? "" : "invisible"}`}
            style={
              pos ? { top: pos.top, left: pos.left, width: pos.width, maxHeight: pos.maxHeight } : { top: 0, left: 0 }
            }
          >
            {step?.next && (
              <button
                type="button"
                role="menuitem"
                onClick={() => setStep(null)}
                className="flex w-full cursor-pointer items-center gap-2 border-b border-surface-border px-4 pt-1.5 pb-2.5 text-left transition-colors hover:bg-surface-hover focus-visible:bg-surface-hover focus-visible:outline-none"
              >
                <CaretLeft size={14} weight="bold" aria-hidden="true" className="shrink-0 text-ink-muted" />
                <span className="min-w-0">
                  <span className="block text-xs font-bold text-ink-primary">{step.label}</span>
                  <span className="block truncate text-xs text-ink-muted">{step.next.prompt}</span>
                </span>
              </button>
            )}
            {(step?.next?.options ?? menu).map((opt) => (
              <button
                key={opt.id}
                type="button"
                role="menuitem"
                data-option=""
                aria-haspopup={opt.next ? "menu" : undefined}
                disabled={opt.disabled}
                onClick={() => {
                  if (opt.next) {
                    setStep(opt);
                    return;
                  }
                  close();
                  opt.onSelect?.();
                }}
                className={`${floatingMenuItem} cursor-pointer focus-visible:bg-surface-hover focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent`}
              >
                <FloatingMenuRow
                  icon={opt.icon}
                  label={opt.label}
                  detail={opt.disabled && opt.disabledReason ? opt.disabledReason : opt.description}
                />
                {opt.next && (
                  <CaretRight size={14} weight="bold" aria-hidden="true" className="ml-auto shrink-0 text-ink-subtle" />
                )}
              </button>
            ))}
          </div>,
          wrapRef.current?.closest<HTMLElement>("[data-overlay-layer]") ?? document.body
        )}
    </div>
  );
}
