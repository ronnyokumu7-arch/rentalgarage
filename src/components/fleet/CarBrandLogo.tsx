// src/components/fleet/CarBrandLogo.tsx
// A car make's logo in a small rounded tile (a car icon when there is no logo).
// In dark mode the tile turns white so dark logos stay visible, like the fleet list.
"use client";

/* eslint-disable @next/next/no-img-element */
import { useState } from "react";
import { CarProfile } from "@phosphor-icons/react";
import { getVehicleBrandLogoUrl } from "@/components/fleet/vehicle-avatar";
import type { Vehicle } from "@/lib/types";

const SIZES = {
  sm: { box: "h-7 w-7", icon: 16 },
  md: { box: "h-12 w-12", icon: 24 },
  lg: { box: "h-14 w-14", icon: 28 },
} as const;

export default function CarBrandLogo({ make, size = "sm" }: { make: string; size?: keyof typeof SIZES }) {
  const url = make ? getVehicleBrandLogoUrl({ make } as Vehicle) : null;
  const [failed, setFailed] = useState(false);
  const showLogo = Boolean(url) && !failed;
  const { box, icon } = SIZES[size];

  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-ui bg-surface-sunken ${box} ${
        showLogo ? "dark:bg-white" : ""
      }`}
    >
      {showLogo ? (
        <img
          src={url as string}
          alt=""
          loading="lazy"
          onError={() => setFailed(true)}
          className="h-3/5 w-3/5 object-contain"
        />
      ) : (
        <CarProfile size={icon} className="text-ink-faint" aria-hidden="true" />
      )}
    </span>
  );
}
