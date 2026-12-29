// src/components/dashboard/mobile-carousel/MobileCarouselCard.tsx
"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { X, PushPin as Pin } from "@phosphor-icons/react/ssr";

import MobileFleetStatusSlide, { type CarouselVehicle } from "./MobileFleetStatusSlide";
import MobilePromoSlide, { PROMOS, PROMO_DISMISS_KEY_PREFIX, type Promo } from "./MobilePromoSlide";

const ROTATION_INTERVAL_MS = 6000;

// Needs Attention is its own widget on the Dashboard, not a slide.
type SlideKey = "fleet" | "promo";

interface MobileCarouselCardProps {
  vehicles: CarouselVehicle[];
}

export default function MobileCarouselCard({ vehicles }: MobileCarouselCardProps) {
  const [dismissedPromoIds, setDismissedPromoIds] = useState<string[]>([]);
  useEffect(() => {
    if (typeof window === "undefined") return;
    const dismissed = PROMOS.filter((p) => sessionStorage.getItem(PROMO_DISMISS_KEY_PREFIX + p.id) === "1").map(
      (p) => p.id
    );
    setDismissedPromoIds(dismissed);
  }, []);

  const activePromos: Promo[] = PROMOS.filter((p) => !dismissedPromoIds.includes(p.id));

  const slides: SlideKey[] = [];
  slides.push("fleet");
  if (activePromos.length > 0) slides.push("promo");

  const [index, setIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [touched, setTouched] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [pinned, setPinned] = useState(false);

  const [hintPulse, setHintPulse] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setHintPulse(false), 1200);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  useEffect(() => {
    if (slides.length <= 1) return;
    if (pinned) return;
    if (hovered) return;
    if (touched) return;
    if (reducedMotion) return;

    const t = setInterval(() => {
      setIndex((i) => (i + 1) % slides.length);
    }, ROTATION_INTERVAL_MS);
    return () => clearInterval(t);
  }, [slides.length, pinned, hovered, touched, reducedMotion]);

  const goTo = useCallback(
    (i: number) => {
      if (i < 0 || i >= slides.length) return;
      setIndex(i);
    },
    [slides.length]
  );

  const activeSlide = slides[index];

  // Swipe left/right with a finger (60 px or more), without a library.
  const swipeStartX = useRef<number | null>(null);
  const onSwipeStart = (e: React.TouchEvent) => {
    swipeStartX.current = e.touches[0]?.clientX ?? null;
  };
  const onSwipeEnd = (e: React.TouchEvent) => {
    const start = swipeStartX.current;
    swipeStartX.current = null;
    const end = e.changedTouches[0]?.clientX;
    if (start == null || end == null) return;
    const moved = end - start;
    if (moved < -60) goTo(index + 1);
    else if (moved > 60) goTo(index - 1);
  };

  const handleDismissPromo = (promoId: string) => {
    if (typeof window !== "undefined") {
      sessionStorage.setItem(PROMO_DISMISS_KEY_PREFIX + promoId, "1");
    }
    setDismissedPromoIds((ids) => [...ids, promoId]);
    setIndex((i) => (i > 0 ? i - 1 : 0));
  };

  const togglePin = () => setPinned((p) => !p);

  // Phones: the section runs edge to edge (like the widgets below it); the slides sit in
  // their own inner box. Every slide is laid in the same grid cell, so the box is always as
  // tall as the tallest slide: it never grows or shrinks while the slides change.
  const OUTER = "-mx-4 sm:-mx-6 px-4 sm:px-6 py-3 bg-surface border-y border-surface-border";
  const INNER = "relative rounded-ui border border-surface-border bg-surface-sunken/40 overflow-hidden";

  if (slides.length === 1 && activeSlide === "fleet") {
    return (
      <section className={OUTER}>
        <div className={INNER}>
          <MobileFleetStatusSlide vehicles={vehicles} />
        </div>
      </section>
    );
  }

  const showPromoX = activeSlide === "promo" && activePromos[0];

  return (
    <section
      className={OUTER}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onTouchStart={() => setTouched(true)}
      onTouchEnd={() => window.setTimeout(() => setTouched(false), 3000)}
    >
      <div className={INNER}>
        {/* ── Control cluster: dots + dismiss + pin (Absolute Top Right) ── */}
        <div className="absolute top-3 right-3 z-20 flex items-center gap-2">
          {slides.length > 1 && (
            <div className="flex items-center gap-1 mr-1">
              {slides.map((key, i) => (
                <button
                  key={key}
                  type="button"
                  aria-label={`Go to slide ${i + 1}`}
                  onClick={() => goTo(i)}
                  className={`
                  transition-all duration-300 rounded-full
                  ${i === index ? "w-4 h-1.5 bg-primary" : "w-1.5 h-1.5 bg-ink-faint/40 hover:bg-ink-muted"}
                  ${hintPulse && i !== index ? "animate-pulse" : ""}
                `}
                />
              ))}
            </div>
          )}

          {showPromoX && (
            <button
              onClick={() => handleDismissPromo(activePromos[0].id)}
              aria-label="Dismiss promo"
              className="p-1.5 rounded-ui text-ink-muted hover:bg-surface-hover hover:text-ink transition-colors bg-surface/50 backdrop-blur-sm"
            >
              <X size={14} aria-hidden="true" />
            </button>
          )}

          <button
            onClick={togglePin}
            aria-label={pinned ? "Unpin slide" : "Pin this slide"}
            className={`p-1.5 rounded-ui transition-all bg-surface/50 backdrop-blur-sm ${
              pinned
                ? "text-primary bg-primary/10 hover:bg-primary/15"
                : "text-ink-muted hover:bg-surface-hover hover:text-ink"
            }`}
          >
            <Pin
              size={14}
              weight="regular"
              className={pinned ? "fill-primary/30 rotate-45" : "rotate-45"}
              aria-hidden="true"
            />
          </button>
        </div>

        {/* Slides, all in one grid cell: the cell takes the tallest one's height. The hidden
          ones are invisible (out of the tab order and screen readers too). */}
        <div className="grid" onTouchStart={onSwipeStart} onTouchEnd={onSwipeEnd}>
          {slides.map((key) => (
            <div
              key={key}
              // The old slide fades out first, then the new one fades in: never both at once.
              className={`col-start-1 row-start-1 flex flex-col transition-[opacity,visibility] motion-reduce:transition-none ${
                key === activeSlide
                  ? "opacity-100 visible duration-200 delay-150"
                  : "opacity-0 invisible pointer-events-none duration-150"
              }`}
            >
              {key === "fleet" && <MobileFleetStatusSlide vehicles={vehicles} />}
              {key === "promo" && activePromos[0] && <MobilePromoSlide promo={activePromos[0]} />}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
