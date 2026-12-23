// src/components/ui/TitleTooltips.tsx
"use client";

import { useEffect, useRef, useState } from "react";
import { TooltipBubble, canHover, markTooltipClosed, tooltipOpenDelay } from "@/components/ui/Tooltip";

const STASH = "data-rg-title";
const TIP_ID = "rg-title-tooltip";

/**
 * Upgrades every plain `title="…"` hint in the app to the premium tooltip.
 *
 * While the pointer (or keyboard focus) is on an element with a title, the
 * title is moved aside so the browser's own black box never appears, and the
 * shared card shows the same text. It is put back as soon as the pointer
 * leaves. Screen readers are pointed at the visible tooltip meanwhile.
 * Mounted once in Providers; nothing to do per page.
 */
export default function TitleTooltips() {
  const [tip, setTip] = useState<{ text: string; anchor: DOMRect } | null>(null);
  const current = useRef<Element | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const addedDescribedBy = useRef(false);
  const held = useRef<Element[]>([]);

  useEffect(() => {
    const putBack = (el: Element) => {
      const text = el.getAttribute(STASH);
      if (text !== null && !el.hasAttribute("title")) el.setAttribute("title", text);
      el.removeAttribute(STASH);
    };

    const restore = () => {
      window.clearTimeout(timer.current);
      const el = current.current;
      if (el) {
        putBack(el);
        if (addedDescribedBy.current) el.removeAttribute("aria-describedby");
      }
      held.current.forEach(putBack);
      held.current = [];
      current.current = null;
      addedDescribedBy.current = false;
      setTip((open) => {
        if (open) markTooltipClosed();
        return null;
      });
    };

    const begin = (el: Element, delay: number) => {
      const text = (el.getAttribute("title") ?? "").trim();
      if (!text) return;
      // Move the title aside at once, so the native tooltip can't appear.
      el.setAttribute(STASH, el.getAttribute("title") ?? "");
      el.removeAttribute("title");
      // Hold back any hint on the elements around it too; otherwise the
      // browser would show the outer one beside ours. One tooltip at a time.
      for (let up = el.parentElement?.closest("[title]"); up; up = up.parentElement?.closest("[title]")) {
        up.setAttribute(STASH, up.getAttribute("title") ?? "");
        up.removeAttribute("title");
        held.current.push(up);
      }
      current.current = el;
      timer.current = window.setTimeout(() => {
        if (current.current !== el || !el.isConnected) return;
        if (!el.hasAttribute("aria-describedby")) {
          el.setAttribute("aria-describedby", TIP_ID);
          addedDescribedBy.current = true;
        }
        setTip({ text, anchor: el.getBoundingClientRect() });
      }, delay);
    };

    const titled = (target: EventTarget | null): Element | null => {
      if (!(target instanceof Element)) return null;
      const el = target.closest("[title]");
      return el && el.tagName !== "IFRAME" ? el : null;
    };

    const onOver = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || !canHover()) return;
      if (current.current && current.current.contains(e.target as Node)) return;
      const el = titled(e.target);
      restore();
      if (el) begin(el, tooltipOpenDelay());
    };
    const onOut = (e: PointerEvent) => {
      const el = current.current;
      if (el && !(e.relatedTarget instanceof Node && el.contains(e.relatedTarget))) restore();
    };
    const onFocusIn = (e: FocusEvent) => {
      const el = titled(e.target);
      if (!el || el !== e.target || !(el as HTMLElement).matches(":focus-visible")) return;
      restore();
      begin(el, 0);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") restore();
    };

    document.addEventListener("pointerover", onOver);
    document.addEventListener("pointerout", onOut);
    document.addEventListener("pointerdown", restore, true);
    document.addEventListener("focusin", onFocusIn);
    document.addEventListener("focusout", restore);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", restore, true);
    window.addEventListener("resize", restore);
    window.addEventListener("blur", restore);
    return () => {
      restore();
      document.removeEventListener("pointerover", onOver);
      document.removeEventListener("pointerout", onOut);
      document.removeEventListener("pointerdown", restore, true);
      document.removeEventListener("focusin", onFocusIn);
      document.removeEventListener("focusout", restore);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", restore, true);
      window.removeEventListener("resize", restore);
      window.removeEventListener("blur", restore);
    };
  }, []);

  if (!tip) return null;
  return (
    <TooltipBubble id={TIP_ID} anchor={tip.anchor}>
      {tip.text}
    </TooltipBubble>
  );
}
