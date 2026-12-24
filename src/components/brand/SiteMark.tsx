// src/components/brand/SiteMark.tsx
// The brand of the address being used (Rental Garage, or an agency on its own
// address such as app.royride.com): its logo if it has one, otherwise the
// initials square plus the name.
"use client";

import Image from "next/image";
import { useSiteBrand } from "@/context/site-brand";

interface SiteMarkProps {
  /** "lg" for sign-in cards, "md" for headers. */
  size?: "md" | "lg";
  /** Without a logo: hide the name and show only the square. */
  squareOnly?: boolean;
}

export default function SiteMark({ size = "md", squareOnly = false }: SiteMarkProps) {
  const { name, signIn, logo } = useSiteBrand();

  if (logo) {
    return (
      <Image
        src={logo.src}
        width={logo.width}
        height={logo.height}
        alt={name}
        priority
        className={`${size === "lg" ? "h-12" : "h-8"} w-auto rounded-ui`}
      />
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
