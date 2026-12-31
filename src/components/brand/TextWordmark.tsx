// src/components/brand/TextWordmark.tsx
// A brand's text logo, typed instead of a picture: sharp at any size and right
// in every theme. Each brand has its own look (globals.css .wm-<brand id>):
// - Rental Garage: "Rental" + navy "Garage" in its own cut of Outfit, whose R has
//   no upright stick, like the official logo (fonts/README.md).
// - Royride (app.royride.com), copied from royride.com's own Wordmark: grey "roy" +
//   blue "ride" in Figtree Bold, with the logo's small open ring above the "i"
//   (drawn as an SVG over a dotless "ı").
// Size it with a text-* class.
"use client";

import type { SiteBrand } from "@/lib/site-brand";

interface TextWordmarkProps {
  /** Whose logo: picks the font, colours and details. */
  look: SiteBrand["id"];
  /** The two parts of the name: the second is the coloured one. */
  parts: [string, string];
  /** The name read out by screen readers. */
  label: string;
  /** "auto" follows the theme; "light"/"dark" for surfaces that never change. */
  surface?: "auto" | "light" | "dark";
  /** A text-* size class; everything scales with it. */
  className?: string;
}

const SURFACE = { auto: "wm-auto", light: "wm-on-light", dark: "wm-on-dark" };

/** Royride's open ring, placed over the dotless "ı". */
function Ring() {
  return (
    <svg
      viewBox="0 0 20 20"
      aria-hidden="true"
      className="absolute left-1/2 top-[0.085em] h-[0.25em] w-[0.25em] -translate-x-[10%]"
    >
      <circle
        cx="10"
        cy="10"
        r="6.6"
        fill="none"
        stroke="var(--wm-ring)"
        strokeWidth="3.6"
        strokeLinecap="round"
        strokeDasharray="31 10.5"
        transform="rotate(36 10 10)"
      />
    </svg>
  );
}

/** The coloured part, with Royride's ring in place of its first "i". */
function SecondPart({ text, ring }: { text: string; ring: boolean }) {
  const i = ring ? text.toLowerCase().indexOf("i") : -1;
  if (i < 0) return <span className="wm-b">{text}</span>;
  return (
    <>
      {i > 0 && <span className="wm-b">{text.slice(0, i)}</span>}
      <span className="wm-b relative">
        ı
        <Ring />
      </span>
      {i + 1 < text.length && <span className="wm-b">{text.slice(i + 1)}</span>}
    </>
  );
}

export default function TextWordmark({
  look,
  parts,
  label,
  surface = "auto",
  className = "text-2xl",
}: TextWordmarkProps) {
  const [first, second] = parts;
  return (
    <span
      role="img"
      aria-label={label}
      className={`wm wm-${look} ${SURFACE[surface]} inline-flex items-baseline ${className}`}
    >
      <span aria-hidden="true" className="wm-a">
        {first}
      </span>
      <span aria-hidden="true" className="wm-b-wrap inline-flex items-baseline">
        <SecondPart text={second} ring={look === "royride"} />
      </span>
    </span>
  );
}
