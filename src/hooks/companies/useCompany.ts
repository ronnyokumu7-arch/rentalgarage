// src/hooks/companies/useCompany.ts
// One company and its staff drivers, kept current.
"use client";

import { useCallback, useEffect, useState } from "react";
import { companiesApi, type Company, type CompanyMember } from "@/lib/api/companies";
import { useLiveRefresh } from "@/hooks/useLiveRefresh";

export function useCompany(id: number) {
  const [company, setCompany] = useState<Company | null>(null);
  const [members, setMembers] = useState<CompanyMember[] | null>(null);
  const [loading, setLoading] = useState(true);

  // `silent` re-reads keep what is shown if they fail.
  const reload = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      const [c, m] = await Promise.allSettled([companiesApi.get(id), companiesApi.members(id)]);
      if (c.status === "fulfilled") setCompany(c.value);
      else if (!silent) setCompany(null);
      if (m.status === "fulfilled") setMembers(m.value);
      else if (!silent) setMembers([]);
      setLoading(false);
    },
    [id]
  );

  useEffect(() => {
    void reload();
  }, [reload]);
  useLiveRefresh(reload, true, ["companies", "clients"]);

  return { company, setCompany, members, loading, reload: () => reload(true) };
}
