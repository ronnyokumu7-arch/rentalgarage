// src/components/dashboard/mobile-carousel/MobilePromoSlide.tsx
"use client";

import Link from "next/link";
import { Sparkle as Sparkles, ArrowUpRight } from "@phosphor-icons/react/ssr";
import { buttonClass } from "@/components/ui/Button";

export interface Promo {
  id: string;
  eyebrow: string;
  headline: string;
  subline: string;
  ctaLabel: string;
  ctaHref: string;
}

interface MobilePromoSlideProps {
  promo: Promo;
}

export const PROMOS: Promo[] = [
  {
    id: "sign-by-link",
    eyebrow: "Tip",
    headline: "Clients sign on their phone",
    subline: "Send the contract link by WhatsApp or email. No printing, no office visit.",
    ctaLabel: "Open bookings",
    ctaHref: "/dashboard/bookings",
  },
  {
    id: "airport-transfer",
    eyebrow: "New feature",
    headline: "Airport transfers are live",
    subline: "Book premium airport runs with dedicated pricing.",
    ctaLabel: "Try it",
    ctaHref: "/dashboard/bookings/new",
  },
];

export const PROMO_DISMISS_KEY_PREFIX = "carousel_promo_dismissed_";

export default function MobilePromoSlide({ promo }: MobilePromoSlideProps) {
  return (
    <div className="p-4 flex flex-col flex-1">
      <div className="space-y-2 pr-16 flex-1">
        <div className="flex items-center gap-1.5">
          <div className="w-5 h-5 rounded-ui bg-primary flex items-center justify-center shadow-sm">
            <Sparkles size={11} className="text-on-brand" aria-hidden="true" />
          </div>
          <span className="text-2xs font-semibold text-primary-text">{promo.eyebrow}</span>
        </div>

        <p className="text-sm font-bold text-ink font-display tracking-tight leading-snug">{promo.headline}</p>
        <p className="text-xs text-ink-muted leading-relaxed">{promo.subline}</p>
      </div>

      <Link href={promo.ctaHref} className={buttonClass({ size: "sm", className: "mt-3 self-start" })}>
        {promo.ctaLabel}
        <ArrowUpRight size={12} aria-hidden="true" />
      </Link>
    </div>
  );
}
