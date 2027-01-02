// src/hooks/companies/useCompanyOptions.ts
// Company types, the documents each needs, and the country's tax wording.
"use client";

import { useEffect, useState } from "react";
import { companiesApi, type CompanyOptions } from "@/lib/api/companies";

// The same for everyone and every screen: read once per visit.
let saved: CompanyOptions | null = null;

export function useCompanyOptions(enabled = true) {
  const [options, setOptions] = useState(saved);
  useEffect(() => {
    if (!enabled || saved) return;
    let gone = false;
    companiesApi
      .options()
      .then((o) => {
        saved = o;
        if (!gone) setOptions(o);
      })
      .catch(() => {});
    return () => {
      gone = true;
    };
  }, [enabled]);
  return options;
}
