// src/hooks/agency-partners/usePartnerListView.ts
// Search, status filter, paging and counts for the partners list.
"use client";

import { useEffect, useMemo, useState } from "react";
import type { FilterOption } from "@/components/ui/FilterDropdown";
import { ACCOUNT_STATUS } from "@/lib/agency-partners/format";
import type { PartnerAccountStatus, PartnerListItem } from "@/lib/agency-partners/types";
import { phoneMatches } from "@/lib/phone";

export const PARTNERS_PAGE_SIZE = 10;

const STATUS_ORDER: PartnerAccountStatus[] = ["active", "invited", "suspended", "inactive"];

export function usePartnerListView(partners: PartnerListItem[]) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  useEffect(() => setPage(1), [search, status]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return partners.filter(
      (p) =>
        (!status || p.account_status === status) &&
        (!q ||
          p.full_name.toLowerCase().includes(q) ||
          p.email.toLowerCase().includes(q) ||
          phoneMatches(p.phone_number, q)),
    );
  }, [partners, search, status]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PARTNERS_PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageItems = useMemo(
    () => filtered.slice((currentPage - 1) * PARTNERS_PAGE_SIZE, currentPage * PARTNERS_PAGE_SIZE),
    [filtered, currentPage],
  );

  const counts = useMemo(() => {
    const byStatus = Object.fromEntries(STATUS_ORDER.map((s) => [s, 0])) as Record<PartnerAccountStatus, number>;
    let cars = 0;
    for (const p of partners) {
      byStatus[p.account_status] += 1;
      cars += p.vehicle_count;
    }
    return { total: partners.length, cars, byStatus };
  }, [partners]);

  const statusOptions: FilterOption[] = STATUS_ORDER.map((s) => ({
    value: s,
    label: ACCOUNT_STATUS[s].label,
    count: counts.byStatus[s],
  }));

  return {
    search,
    setSearch,
    status,
    setStatus,
    currentPage,
    setPage,
    totalPages,
    totalItems: filtered.length,
    pageItems,
    counts,
    statusOptions,
    filtering: Boolean(search.trim() || status),
  };
}
