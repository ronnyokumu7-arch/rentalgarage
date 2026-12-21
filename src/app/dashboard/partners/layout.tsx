// src/app/dashboard/partners/layout.tsx
// Partner screens stay current on their own: new requests, trips and money appear without a refresh.
"use client";

import type { ReactNode } from "react";
import { useLiveQueries } from "@/hooks/useLiveQueries";

export default function AgencyPartnersLayout({ children }: { children: ReactNode }) {
  useLiveQueries(["agency-partners"]);
  return children;
}
