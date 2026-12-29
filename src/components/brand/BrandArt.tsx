// src/components/brand/BrandArt.tsx
// The brand's own logo art (Rental Garage's wordmark or RG mark): dark letters
// on light surfaces, light letters on dark ones. Renders nothing if the site's
// brand has no such art (e.g. app.royride.com, which uses its own logo).
"use client";

import Image from "next/image";
import { useSiteBrand } from "@/context/site-brand";

interface BrandArtProps {
  kind: "wordmark" | "mark";
  /** Height classes, e.g. "h-7". Width follows the art. */
  className?: string;
  /** "auto" follows the theme; "light"/"dark" for surfaces that never change (sign-in panels, emails). */
  surface?: "auto" | "light" | "dark";
  priority?: boolean;
}

export default function BrandArt({ kind, className = "h-8", surface = "auto", priority = false }: BrandArtProps) {
  const { name, art } = useSiteBrand();
  if (!art) return null;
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
