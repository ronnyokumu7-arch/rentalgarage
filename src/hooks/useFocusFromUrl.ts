// src/hooks/useFocusFromUrl.ts
// A record a link points at, e.g. /dashboard/financials?tab=contracts&contract=12
// from a Recent Activity card. Read once from the URL (lists here rewrite their
// URL to keep filters in sync, which drops the id), it opens the page of the
// list that holds the record so the table can highlight it. Changing the search
// or a filter lets go of it.
"use client";

import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";

interface Options<T extends { id: number }> {
  /** The URL parameter, e.g. "contract". */
  param: string;
  /** The filtered list, in display order. */
  items: T[];
  loading: boolean;
  pageSize: number;
  setCurrentPage: (page: number) => void;
  /** Anything that changes when the person searches or filters. */
  filtersKey: string;
}

export function useFocusFromUrl<T extends { id: number }>({
  param,
  items,
  loading,
  pageSize,
  setCurrentPage,
  filtersKey,
}: Options<T>): number | null {
  const fromUrl = useSearchParams().get(param);
  const [focusId, setFocusId] = useState<number | null>(() => (fromUrl ? Number(fromUrl) : null));

  // A new link while the page is open.
  useEffect(() => {
    if (fromUrl && Number(fromUrl) !== focusId) setFocusId(Number(fromUrl));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fromUrl]);

  // Once the list is in, open the page that holds the record (once per record).
  const placed = useRef<number | null>(null);
  useEffect(() => {
    if (focusId == null || loading || placed.current === focusId) return;
    const index = items.findIndex((item) => item.id === focusId);
    if (index < 0) return;
    placed.current = focusId;
    setCurrentPage(Math.floor(index / pageSize) + 1);
  }, [focusId, loading, items, pageSize, setCurrentPage]);

  // The person searched or filtered: they've moved on.
  const startKey = useRef(filtersKey);
  useEffect(() => {
    if (filtersKey === startKey.current) return;
    startKey.current = filtersKey;
    setFocusId(null);
    placed.current = null;
  }, [filtersKey]);

  return focusId;
}
