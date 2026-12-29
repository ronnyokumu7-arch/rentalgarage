// src/components/partner/layout/PartnerBrand.tsx
// The portal's name: Rental Garage, or the agency on its own address (e.g. app.royride.com).
"use client";

import Link from "next/link";
import SiteMark from "@/components/brand/SiteMark";
import { useSiteBrand } from "@/context/site-brand";
import { hasWordmark } from "@/lib/site-brand";

export default function PartnerBrand() {
  const site = useSiteBrand();
  const { name, signIn } = site;
  if (hasWordmark(site)) {
    return (
      <Link href="/partner/dashboard" className="flex flex-col items-start gap-1">
        <SiteMark />
        <span className="block text-2xs font-semibold uppercase tracking-wider text-primary">Partner</span>
      </Link>
    );
  }
  return (
    <Link href="/partner/dashboard" className="flex items-center gap-2">
      <div className="w-8 h-8 rounded-ui bg-gradient-brand flex items-center justify-center">
        <span className="text-on-brand font-bold text-sm">{signIn.initials}</span>
      </div>
      <div className="leading-tight">
        <span className="block font-display font-bold text-lg text-ink-primary tracking-tight">{name}</span>
        <span className="block text-2xs font-semibold uppercase tracking-wider text-primary">Partner</span>
      </div>
    </Link>
  );
}
