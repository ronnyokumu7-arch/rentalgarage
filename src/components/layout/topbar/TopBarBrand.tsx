// src/components/layout/topbar/TopBarBrand.tsx
// The name at the left of the app's top bar: the RentalGarage logo, or on an agency's own
// address (app.royride.com) that agency's name in its two logo tones.
"use client";

import Link from "next/link";
import { useAuth } from "@/context/auth-context";
import BrandArt from "@/components/brand/BrandArt";
import { useSiteBrand } from "@/context/site-brand";
import { getHomePathForRole } from "@/lib/auth-routing";

export default function TopBarBrand() {
  const { user } = useAuth();
  const { name, appWordmark } = useSiteBrand();

  return (
    <Link
      href={getHomePathForRole(user?.role)}
      aria-label={`${name}, home`}
      className="flex flex-col justify-center flex-shrink-0 min-w-0"
    >
      {appWordmark ? (
        <span className="text-xl sm:text-2xl font-extrabold tracking-tight leading-none" aria-hidden="true">
          <span className="text-ink-subtle">{appWordmark[0]}</span>
          <span className="text-info-text">{appWordmark[1]}</span>
        </span>
      ) : (
        <BrandArt kind="wordmark" className="h-6 sm:h-7" priority />
      )}
    </Link>
  );
}
