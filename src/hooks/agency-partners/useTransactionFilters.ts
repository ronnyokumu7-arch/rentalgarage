// src/hooks/agency-partners/useTransactionFilters.ts
// Filter state for a partner's transactions. Opens on the current payout cycle.
"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { agencyPartnersApi } from "@/lib/api/agencyPartners";
import type { LedgerEntryType, LedgerQuery } from "@/lib/agency-partners/types";
import { agencyPartnerKeys, useAgencyPartnerScope } from "@/hooks/agency-partners/agencyPartnerKeys";

/** "all" shows every cycle; otherwise a cycle's start date (YYYY-MM-DD). */
export type CycleChoice = "all" | string;

export function useTransactionFilters(partnerId: number) {
  const { scope, isAdmin } = useAgencyPartnerScope();
  const options = useQuery({
    queryKey: agencyPartnerKeys.ledgerFilters(scope, partnerId),
    queryFn: () => agencyPartnersApi.ledgerFilters(partnerId),
    enabled: isAdmin && partnerId > 0,
  });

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
    return (id: number | null) => (id ? plates.get(id) ?? null : null);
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
