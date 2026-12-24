// src/context/site-brand.tsx
// Hands the brand chosen from the address (src/lib/site-brand.ts) to client
// components. The root layout picks it on the server, so the first paint
// already shows the right brand (no flash of Rental Garage on app.royride.com).
"use client";

import { createContext, useContext, type ReactNode } from "react";
import { RENTAL_GARAGE, type SiteBrand } from "@/lib/site-brand";

const SiteBrandContext = createContext<SiteBrand>(RENTAL_GARAGE);

export function SiteBrandProvider({ brand, children }: { brand: SiteBrand; children: ReactNode }) {
  return <SiteBrandContext.Provider value={brand}>{children}</SiteBrandContext.Provider>;
}

export function useSiteBrand(): SiteBrand {
  return useContext(SiteBrandContext);
}
