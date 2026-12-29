// src/components/brand/TextWordmark.tsx
// An agency's text logo, typed instead of a picture: sharp at any size and right
// in every theme. Today only Royride (app.royride.com) has one, copied from
// royride.com's own Wordmark: grey "roy" + blue "ride" in Figtree Bold, with the
// logo's small open ring above the "i" (drawn as an SVG over a dotless "ı").
// Colours and font live in globals.css (.wm*). Size it with a text-* class.
"use client";

interface TextWordmarkProps {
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

/** The logo's open ring, placed over the dotless "ı". */
function Ring() {
  return (
    <svg
      viewBox="0 0 20 20"
      aria-hidden="true"
      className="absolute left-1/2 top-[0.13em] h-[0.25em] w-[0.25em] -translate-x-[10%]"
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

export default function TextWordmark({ parts, label, surface = "auto", className = "text-2xl" }: TextWordmarkProps) {
  const [first, second] = parts;
  // The ring takes the place of the first "i" in the coloured part.
  const i = second.toLowerCase().indexOf("i");

  return (
    <span role="img" aria-label={label} className={`wm ${SURFACE[surface]} inline-flex items-baseline ${className}`}>
      <span aria-hidden="true" className="wm-a">
        {first}
      </span>
      <span aria-hidden="true" className="wm-b-wrap inline-flex items-baseline">
        {i < 0 ? (
          <span className="wm-b">{second}</span>
        ) : (
          <>
            {i > 0 && <span className="wm-b">{second.slice(0, i)}</span>}
            <span className="wm-b relative">
              ı
              <Ring />
            </span>
            {i + 1 < second.length && <span className="wm-b">{second.slice(i + 1)}</span>}
          </>
        )}
      </span>
    </span>
  );
}
