// src/components/brand/BrandArt.tsx
// The brand's own logo art (Rental Garage's wordmark or RG mark): dark letters
// on light surfaces, light letters on dark ones. A brand with a typed logo
// instead (app.royride.com) gets that as its wordmark (components/brand/TextWordmark).
// Renders nothing if the brand has neither.
"use client";

import Image from "next/image";
import { useSiteBrand } from "@/context/site-brand";
import TextWordmark from "@/components/brand/TextWordmark";

interface BrandArtProps {
  kind: "wordmark" | "mark";
  /** Height classes, e.g. "h-7". Width follows the art. */
  className?: string;
  /** "auto" follows the theme; "light"/"dark" for surfaces that never change (sign-in panels, emails). */
  surface?: "auto" | "light" | "dark";
  priority?: boolean;
}

/** The text logo's size for an art height class (same visual height). Written out in full so Tailwind sees every class. */
const TEXT_FOR_HEIGHT: Record<string, string> = {
  "h-5": "text-xl",
  "h-6": "text-2xl",
  "h-7": "text-3xl",
  "h-8": "text-3xl",
  "h-9": "text-4xl",
  "h-10": "text-4xl",
  "h-12": "text-5xl",
  "sm:h-6": "sm:text-2xl",
  "sm:h-7": "sm:text-3xl",
};

function textSizeFor(heightClasses: string): string {
  const sizes = heightClasses
    .split(/\s+/)
    .map((c) => TEXT_FOR_HEIGHT[c])
    .filter(Boolean);
  return sizes.length ? sizes.join(" ") : "text-2xl";
}

export default function BrandArt({ kind, className = "h-8", surface = "auto", priority = false }: BrandArtProps) {
  const { name, art, textLogo } = useSiteBrand();
  if (!art) {
    if (kind !== "wordmark" || !textLogo) return null;
    return <TextWordmark parts={textLogo} label={name} surface={surface} className={textSizeFor(className)} />;
  }
  const a = art[kind];
  // `eager` = load at once. With "auto" all three versions are on the page
  // but the theme hides two; left lazy, the browser skips the hidden ones
  // instead of downloading every version.
  const img = (src: string, extra: string, eager = priority) => (
    <Image
      src={src}
      width={a.width}
      height={a.height}
      alt={name}
      priority={eager}
      loading={eager ? undefined : "lazy"}
      className={`${className} w-auto ${extra}`}
    />
  );
  if (surface === "light") return img(a.onLight, "block");
  if (surface === "dark") return img(a.onDark, "block");
  return (
    <>
      {img(a.onLight, "block brand-art-light", false)}
      {img(a.onDark, a.onPremium ? "brand-art-dark brand-art-not-premium" : "brand-art-dark", false)}
      {a.onPremium && img(a.onPremium, "brand-art-premium", false)}
    </>
  );
}
