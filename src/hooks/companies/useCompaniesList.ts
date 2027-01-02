// src/hooks/companies/useCompaniesList.ts
// The Corporate tab's list: search, status filter and counts, kept current.
"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { companiesApi, type CompanyListItem } from "@/lib/api/companies";
import { COMPANY_STATUS } from "@/lib/companies/status";
import { useLiveRefresh } from "@/hooks/useLiveRefresh";

export const ARCHIVED = "archived";
const PAGE_SIZE = 10;

const matches = (c: CompanyListItem, query: string) =>
  [c.name, c.trading_name, c.tax_id, c.registration_number, c.email, c.phone, c.admin?.full_name, c.admin?.email].some(
    (v) => v?.toLowerCase().includes(query)
  );

export function useCompaniesList() {
  const [companies, setCompanies] = useState<CompanyListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const archived = filter === ARCHIVED;
  // Switching to Archived and back quickly: only the latest answer counts.
  const request = useRef(0);

  const load = useCallback(
    async (silent = false) => {
      const mine = ++request.current;
      if (!silent) setLoading(true);
      try {
        const rows = await companiesApi.list(archived);
        if (mine !== request.current) return;
        setCompanies(rows);
        setFailed(false);
      } catch {
        if (mine === request.current && !silent) setFailed(true);
      } finally {
        if (mine === request.current) setLoading(false);
      }
    },
    [archived]
  );

  useEffect(() => {
    void load();
  }, [load]);
  useLiveRefresh(load, true, ["companies", "clients"]);

  const counts = useMemo(() => {
    const by: Record<string, number> = { pending: 0, approved: 0, rejected: 0, suspended: 0 };
    if (!archived) companies.forEach((c) => (by[c.status] += 1));
    return by;
  }, [companies, archived]);

  const shown = useMemo(() => {
    const query = search.trim().toLowerCase();
    return companies.filter((c) => (!filter || archived || c.status === filter) && (!query || matches(c, query)));
  }, [companies, search, filter, archived]);

  // Counts are of companies in use, so they're left out while the archive shows.
  const filterOptions = [
    ...Object.entries(COMPANY_STATUS).map(([value, s]) => ({
      label: s.label,
      value,
      count: archived ? undefined : counts[value],
    })),
    { label: "Archived", value: ARCHIVED },
  ];

  const totalPages = Math.max(1, Math.ceil(shown.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);

  return {
    loading,
    failed,
    reload: load,
    isEmpty: !companies.length && !archived,
    archived,
    shown,
    paged: shown.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE),
    counts,
    search,
    setSearch: (v: string) => {
      setSearch(v);
      setPage(1);
    },
    filter,
    setFilter: (v: string | null) => {
      setFilter(v);
      setPage(1);
    },
    filterOptions,
    currentPage,
    setPage,
    totalPages,
    pageSize: PAGE_SIZE,
  };
}

export type CompaniesList = ReturnType<typeof useCompaniesList>;
