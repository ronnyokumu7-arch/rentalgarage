// src/components/brand/SiteMark.tsx
// The brand of the address being used (Rental Garage, or an agency on its own
// address such as app.royride.com): its logo (Rental Garage's wordmark or RG
// mark, or the agency's text logo), otherwise the initials square plus the name.
"use client";

import BrandArt from "@/components/brand/BrandArt";
import { useSiteBrand } from "@/context/site-brand";

interface SiteMarkProps {
  /** "lg" for sign-in cards, "md" for headers. */
  size?: "md" | "lg";
  /** Without a logo: hide the name and show only the square. */
  squareOnly?: boolean;
}

export default function SiteMark({ size = "md", squareOnly = false }: SiteMarkProps) {
  const { name, signIn, art, textLogo } = useSiteBrand();

  // A text logo has no square version: it shows whole, even where a square was asked for.
  if (textLogo && !art) {
    return <BrandArt kind="wordmark" className={size === "lg" ? "h-9" : "h-7"} priority />;
  }

  if (art) {
    return squareOnly ? (
      <BrandArt kind="mark" className={size === "lg" ? "h-10" : "h-7"} priority />
    ) : (
      <BrandArt kind="wordmark" className={size === "lg" ? "h-9" : "h-7"} priority />
    );
  }

  const square = size === "lg" ? "w-12 h-12 text-base" : "w-8 h-8 text-sm";
  return (
    <span className="inline-flex items-center gap-2">
      <span
        className={`${square} rounded-ui bg-gradient-brand flex items-center justify-center text-on-brand font-bold shrink-0`}
        aria-hidden={squareOnly ? undefined : true}
        aria-label={squareOnly ? name : undefined}
      >
        {signIn.initials}
      </span>
      {!squareOnly && <span className="font-display font-bold text-lg text-ink-primary tracking-tight">{name}</span>}
    </span>
  );
}
