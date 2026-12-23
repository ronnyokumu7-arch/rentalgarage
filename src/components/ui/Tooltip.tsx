// src/components/ui/Tooltip.tsx
"use client";

import { cloneElement, isValidElement, useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import type { ReactElement, ReactNode } from "react";
import { createPortal } from "react-dom";

/**
 * The one tooltip look for the whole app: a light surface card with a fine
 * border, soft shadow and a small arrow (dark card in dark mode, via tokens).
 *
 * - Plain `title="…"` hints are upgraded automatically by <TitleTooltips />.
 * - Use <Tooltip title="Unpaid" content="KES 10,000 due 25 Dec"> for a richer
 *   hint with a heading and a description.
 * - Phones have no hover, so tooltips never show there: anything important
 *   must also be visible or in a tap menu.
 */

export type TooltipSide = "top" | "bottom" | "left" | "right";

/** Light card classes for rich hover cards (booking previews, calendar cards). */
export const TOOLTIP_CARD =
  "rounded-ui border border-[var(--color-surface-border)] bg-[var(--color-surface)] text-[var(--color-ink)] shadow-[var(--shadow-dropdown)]";

/**
 * Every tooltip: dark in light mode, light in dark mode (the ink and surface
 * tokens swap with the theme).
 */
export const TOOLTIP_INVERSE =
  "rounded-ui border border-transparent bg-tooltip text-tooltip-ink shadow-[var(--shadow-lg)]";

const GAP = 8; // between the item and the card
const EDGE = 8; // keep clear of the window edge
const OPEN_DELAY = 300;
const REGROUP_MS = 400; // moving along a row of buttons opens the next one at once

let lastClosedAt = 0;
/** Delay before opening: none while the person is moving between hints. */
export function tooltipOpenDelay(): number {
  return Date.now() - lastClosedAt < REGROUP_MS ? 0 : OPEN_DELAY;
}
export function markTooltipClosed(): void {
  lastClosedAt = Date.now();
}

/** True on devices with a real hover pointer (not phones and tablets). */
export function canHover(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
}

interface Placement {
  side: TooltipSide;
  left: number;
  top: number;
  arrow: number; // arrow offset along the card edge, in px
}

function place(anchor: DOMRect, width: number, height: number, wanted: TooltipSide): Placement {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  let side = wanted;
  if (side === "top" && anchor.top - height - GAP < EDGE) side = "bottom";
  else if (side === "bottom" && anchor.bottom + height + GAP > vh - EDGE) side = "top";
  else if (side === "right" && anchor.right + width + GAP > vw - EDGE) side = "left";
  else if (side === "left" && anchor.left - width - GAP < EDGE) side = "right";

  let left: number;
  let top: number;
  if (side === "top" || side === "bottom") {
    left = anchor.left + anchor.width / 2 - width / 2;
    top = side === "top" ? anchor.top - height - GAP : anchor.bottom + GAP;
  } else {
    left = side === "right" ? anchor.right + GAP : anchor.left - width - GAP;
    top = anchor.top + anchor.height / 2 - height / 2;
  }
  left = Math.min(Math.max(left, EDGE), vw - width - EDGE);
  top = Math.min(Math.max(top, EDGE), vh - height - EDGE);

  const along =
    side === "top" || side === "bottom" ? anchor.left + anchor.width / 2 - left : anchor.top + anchor.height / 2 - top;
  const size = side === "top" || side === "bottom" ? width : height;
  return { side, left, top, arrow: Math.min(Math.max(along, 12), size - 12) };
}

/** The card grows out of its arrow, i.e. from the edge facing the item. */
const GROW_FROM: Record<TooltipSide, string> = {
  top: "origin-bottom",
  bottom: "origin-top",
  left: "origin-right",
  right: "origin-left",
};

/** The small arrow; sits on the card edge facing the item. */
export function TooltipArrow({
  side,
  offset,
  tone = "inverse",
}: {
  side: TooltipSide;
  offset?: number;
  tone?: "card" | "inverse";
}) {
  const edge = {
    top: "top-full -mt-1 border-b border-r",
    bottom: "bottom-full -mb-1 border-t border-l",
    left: "left-full -ml-1 border-t border-r",
    right: "right-full -mr-1 border-b border-l",
  }[side];
  const along = side === "top" || side === "bottom" ? "left" : "top";
  return (
    <span
      aria-hidden="true"
      className={`absolute h-2 w-2 rotate-45 ${
        tone === "inverse" ? "border-transparent bg-tooltip" : "border-[var(--color-surface-border)] bg-[var(--color-surface)]"
      } ${edge} ${
        offset === undefined ? (along === "left" ? "left-1/2 -translate-x-1/2" : "top-1/2 -translate-y-1/2") : ""
      }`}
      // Only the computed arrow position is inline; everything else is tokens.
      style={offset === undefined ? undefined : { [along]: offset - 4 }}
    />
  );
}

interface BubbleProps {
  id: string;
  anchor: DOMRect;
  side?: TooltipSide;
  title?: ReactNode;
  children: ReactNode;
}

/**
 * Lays out a plain hint so it reads like a small card, not raw lines:
 * - one line: as is;
 * - "Label: value" lines: label soft on the left, value bold on the right;
 * - other multi-line text: the first line bold as a heading, the rest softer.
 */
function TooltipText({ text }: { text: string }) {
  const lines = text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length <= 1) return <>{lines[0] ?? text}</>;

  const pair = (l: string) => {
    const m = /^([^:]{1,24}):\s+(.+)$/.exec(l);
    return m ? { label: m[1], value: m[2] } : null;
  };
  const pairs = lines.map(pair);
  if (pairs.every(Boolean)) {
    return (
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
        {pairs.map((p, i) => (
          <div key={i} className="contents">
            <dt className="font-normal text-tooltip-ink/65">{p!.label}</dt>
            <dd className="text-right font-semibold tabular-nums">{p!.value}</dd>
          </div>
        ))}
      </dl>
    );
  }
  const [head, ...rest] = lines;
  return (
    <>
      <p className="font-semibold">{head}</p>
      {rest.map((l, i) => (
        <p key={i} className="mt-0.5 font-normal text-tooltip-ink/70">
          {l}
        </p>
      ))}
    </>
  );
}

/** Renders the card in a portal, measured and placed before it paints. */
export function TooltipBubble({ id, anchor, side = "top", title, children }: BubbleProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<Placement | null>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    setPos(place(anchor, el.offsetWidth, el.offsetHeight, side));
  }, [anchor, side]);

  if (typeof document === "undefined") return null;
  return createPortal(
    <div
      ref={ref}
      id={id}
      role="tooltip"
      className={`pointer-events-none fixed z-[10000] max-w-[260px] px-3 py-2 text-xs font-medium leading-snug ${TOOLTIP_INVERSE} ${
        pos ? `animate-tooltip-in ${GROW_FROM[pos.side]}` : "invisible"
      }`}
      // Computed coordinates only.
      style={pos ? { left: pos.left, top: pos.top } : { left: 0, top: 0 }}
    >
      {title && <p className="mb-1 font-semibold">{title}</p>}
      <div className={`break-words ${title ? "font-normal text-tooltip-ink/70" : ""}`}>
        {typeof children === "string" ? <TooltipText text={children} /> : children}
      </div>
      {pos && <TooltipArrow side={pos.side} offset={pos.arrow} tone="inverse" />}
    </div>,
    document.body
  );
}

interface TooltipProps {
  /** The description (or the only line). */
  content: ReactNode;
  /** Optional bold heading above the description. */
  title?: ReactNode;
  side?: TooltipSide;
  /** One element that can take a ref and pointer/focus handlers. */
  children: ReactElement;
}

/** A rich tooltip around one element, e.g. a status pill or an amount. */
export function Tooltip({ content, title, side = "top", children }: TooltipProps) {
  const id = useId();
  const [anchor, setAnchor] = useState<DOMRect | null>(null);
  const timer = useRef<number | undefined>(undefined);

  const close = useCallback(() => {
    window.clearTimeout(timer.current);
    setAnchor((open) => {
      if (open) markTooltipClosed();
      return null;
    });
  }, []);

  const openFor = (el: Element, delay: number) => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setAnchor(el.getBoundingClientRect()), delay);
  };

  useEffect(() => {
    if (!anchor) return;
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [anchor, close]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  if (!isValidElement(children)) return children;
  const own = children.props as Record<string, ((e: never) => void) | undefined>;
  const chain = (name: string, fn: (e: React.SyntheticEvent) => void) => (e: React.SyntheticEvent) => {
    own[name]?.(e as never);
    fn(e);
  };

  return (
    <>
      {cloneElement(children as ReactElement<Record<string, unknown>>, {
        "aria-describedby": anchor ? id : undefined,
        onPointerEnter: chain("onPointerEnter", (e) => {
          if ((e as React.PointerEvent).pointerType === "mouse" && canHover())
            openFor(e.currentTarget as Element, tooltipOpenDelay());
        }),
        onPointerLeave: chain("onPointerLeave", close),
        onPointerDown: chain("onPointerDown", close),
        onFocus: chain("onFocus", (e) => {
          if ((e.currentTarget as Element).matches(":focus-visible")) openFor(e.currentTarget as Element, 0);
        }),
        onBlur: chain("onBlur", close),
        onKeyDown: chain("onKeyDown", (e) => {
          if ((e as React.KeyboardEvent).key === "Escape") close();
        }),
      })}
      {anchor && (
        <TooltipBubble id={id} anchor={anchor} side={side} title={title}>
          {content}
        </TooltipBubble>
      )}
    </>
  );
}

export default Tooltip;
