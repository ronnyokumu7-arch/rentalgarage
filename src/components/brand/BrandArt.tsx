// src/components/brand/BrandArt.tsx
// The brand's logo, typed (components/brand/TextWordmark): the whole name, or its
// short version for small square spots ("RG"). Sized by height classes so callers
// can place it like a picture. Renders nothing if the brand has no such logo.
"use client";

import { useSiteBrand } from "@/context/site-brand";
import TextWordmark from "@/components/brand/TextWordmark";

interface BrandArtProps {
  kind: "wordmark" | "mark";
  /** Height classes, e.g. "h-7": the logo is drawn at the matching text size. */
  className?: string;
  /** "auto" follows the theme; "light"/"dark" for surfaces that never change (sign-in panels). */
  surface?: "auto" | "light" | "dark";
}

/** The text logo's size for a height class (same visual height). Written out in full so Tailwind sees every class. */
const TEXT_FOR_HEIGHT: Record<string, string> = {
  "h-3": "text-sm",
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

export default function BrandArt({ kind, className = "h-8", surface = "auto" }: BrandArtProps) {
  const { id, name, textLogo, textMark } = useSiteBrand();
  const parts = kind === "mark" ? textMark : textLogo;
  if (!parts) return null;
  const extra = className
    .split(/\s+/)
    .filter((c) => c && !TEXT_FOR_HEIGHT[c])
    .join(" ");
  return (
    <TextWordmark
      look={id}
      parts={parts}
      label={name}
      surface={surface}
      className={`${textSizeFor(className)} ${extra}`.trim()}
    />
  );
}
