// src/hooks/partner-money/useTransactionFilters.ts
// Filter state for a partner's transactions, in either portal. Opens on the current payout cycle.
"use client";

import { useMemo, useState } from "react";
import { useQuery, type QueryKey } from "@tanstack/react-query";
import type { LedgerEntryType, LedgerFilterOptions, LedgerQuery } from "@/lib/agency-partners/types";

/** "all" shows every cycle; otherwise a cycle's start date (YYYY-MM-DD). */
export type CycleChoice = "all" | string;

interface Source {
  /** Cache key for the filter options (cycles and cars). */
  queryKey: QueryKey;
  load: () => Promise<LedgerFilterOptions>;
  enabled: boolean;
}

export function useTransactionFilters({ queryKey, load, enabled }: Source) {
  const options = useQuery({ queryKey, queryFn: load, enabled });

  const [entryType, setEntryType] = useState<LedgerEntryType | null>(null);
  const [vehicleId, setVehicleId] = useState<number | null>(null);
  const [chosenCycle, setCycle] = useState<CycleChoice | null>(null);

  const cycles = useMemo(() => options.data?.cycles ?? [], [options.data]);
  const vehicles = useMemo(() => options.data?.vehicles ?? [], [options.data]);
  // Until someone picks, show the current cycle (or the last one of an ended partnership).
  const cycle: CycleChoice = chosenCycle ?? (cycles.find((c) => c.current) ?? cycles[0])?.start ?? "all";

  const query = useMemo<LedgerQuery>(() => {
    const picked = cycle === "all" ? undefined : cycles.find((c) => c.start === cycle);
    return {
      ...(entryType ? { entry_type: entryType } : {}),
      ...(vehicleId ? { vehicle_id: vehicleId } : {}),
      ...(picked ? { period_from: picked.start, period_to: picked.end } : {}),
    };
  }, [entryType, vehicleId, cycle, cycles]);

  const plateFor = useMemo(() => {
    const plates = new Map(vehicles.map((v) => [v.id, v.plate_number]));
    return (id: number | null) => (id ? (plates.get(id) ?? null) : null);
  }, [vehicles]);

  return {
    ready: !options.isPending,
    cycles,
    vehicles,
    entryType,
    setEntryType,
    vehicleId,
    setVehicleId,
    cycle,
    setCycle,
    query,
    plateFor,
    narrowed: Boolean(entryType || vehicleId || cycle !== "all"),
  };
}

export type TransactionFilters = ReturnType<typeof useTransactionFilters>;
