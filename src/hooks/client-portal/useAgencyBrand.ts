// src/hooks/client-portal/useAgencyBrand.ts
// Name and logo for an agency's own login link (public, nothing else).
"use client";

import { useEffect, useState } from "react";
import { clientPortalLoginApi } from "@/lib/api/clientPortalLogin";

export interface AgencyBrand {
  name: string;
  logo_url: string | null;
}

export function useAgencyBrand(tenantId: number | null) {
  const [brand, setBrand] = useState<AgencyBrand | null>(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!tenantId) return;
    let active = true;
    setBrand(null);
    setNotFound(false);
    clientPortalLoginApi
      .agencyBrand(tenantId)
      .then((data) => active && setBrand(data))
      .catch((err) => active && setNotFound(err?.response?.status === 404));
    return () => {
      active = false;
    };
  }, [tenantId]);

  return { brand, notFound };
}
