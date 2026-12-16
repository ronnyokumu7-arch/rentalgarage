// src/hooks/financials/useEntitySelector.ts
"use client";

import { useState, useEffect, useMemo, useCallback, useRef } from "react";

interface UseEntitySelectorOptions<T> {
  fetcher: () => Promise<T[]>;
  searchKeys: string[];
  initialData?: T[];
}

export function useEntitySelector<T>({ fetcher, searchKeys, initialData = [] }: UseEntitySelectorOptions<T>) {
  const [data, setData] = useState<T[]>(initialData);
  const [loading, setLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [search, setSearch] = useState("");

  // ✅ Use a ref to store the latest fetcher (avoids infinite loop)
  const fetcherRef = useRef(fetcher);
  useEffect(() => {
    fetcherRef.current = fetcher;
  }, [fetcher]);

  // ✅ FIX: Added 'silent' parameter. Background polls skip loading state and error clearing.
  const fetchData = useCallback(async (silent = false) => {
    if (!silent) {
      setLoading(true);
      setHasError(false);
    }
    try {
      const result = await fetcherRef.current();
      setData(result);
    } catch (error) {
      console.error("Failed to fetch entities:", error);
      if (!silent) {
        setData([]);
        setHasError(true);
      }
      // In silent mode, we keep the old data so the dropdown remains usable
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  }, []);

  // Initial load (LOUD)
  useEffect(() => {
    fetchData(false);
  }, [fetchData]);

  const filteredData = useMemo(() => {
    if (!search.trim()) return data;
    const searchLower = search.toLowerCase();
    
    return data.filter((item) => {
      return searchKeys.some((key) => {
        // ✅ Handle nested keys (e.g., "client.full_name", "vehicle.plate_number")
        const value = key.split('.').reduce((obj: any, k: string) => {
          return obj && obj[k] !== undefined ? obj[k] : undefined;
        }, item);
        
        // ✅ Fallback to flat fields (e.g., client_name, vehicle_plate)
        const flatValue = (item as any)[key];
        const finalValue = value !== undefined ? value : flatValue;
        
        if (finalValue === null || finalValue === undefined) return false;
        return String(finalValue).toLowerCase().includes(searchLower);
      });
    });
  }, [data, search, searchKeys]);

  // ✅ Helper to find selected entity by ID
  const getById = useCallback((id: number | null): T | undefined => {
    if (!id) return undefined;
    return data.find((item: any) => item.id === id);
  }, [data]);

  return {
    data,
    loading,
    hasError,
    search,
    setSearch,
    filteredData,
    refetch: () => fetchData(false),       // Manual refetch is loud
    refetchSilent: () => fetchData(true),  // Explicit silent refetch for background events
    getById,
  };
}
