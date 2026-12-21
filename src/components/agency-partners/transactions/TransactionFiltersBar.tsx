// src/components/agency-partners/transactions/TransactionFiltersBar.tsx
// Type, car and payout-cycle pickers for a partner's transactions.
"use client";

import { CalendarBlank, Car, Tag } from "@phosphor-icons/react";
import FilterDropdown, { type FilterOption } from "@/components/ui/FilterDropdown";
import type { TransactionFilters } from "@/hooks/agency-partners/useTransactionFilters";
import { addDays, formatDay } from "@/lib/agency-partners/format";
import type { LedgerCycle, LedgerEntryType } from "@/lib/agency-partners/types";

const TYPE_OPTIONS: FilterOption[] = [
  { value: "earning", label: "Earnings" },
  { value: "deduction", label: "Deductions" },
  { value: "payout", label: "Payouts" },
];

export function cycleLabel(cycle: LedgerCycle): string {
  const range = `${formatDay(cycle.start)} – ${formatDay(addDays(cycle.end, -1))}`;
  return cycle.current ? `This cycle (${range})` : range;
}

export default function TransactionFiltersBar({ filters }: { filters: TransactionFilters }) {
  const cycleOptions: FilterOption[] = [
    ...filters.cycles.map((c) => ({ value: c.start, label: cycleLabel(c) })),
    { value: "all", label: "All time" },
  ];
  const carOptions: FilterOption[] = filters.vehicles.map((v) => ({ value: String(v.id), label: v.plate_number }));

  return (
    <div className="flex flex-wrap items-center gap-2">
      <FilterDropdown
        filterId="transactions-cycle"
        label="Cycle"
        icon={CalendarBlank}
        options={cycleOptions}
        value={filters.cycle}
        onChange={(value) => filters.setCycle(value ?? "all")}
        allowClear={false}
        variant="ghost"
      />
      <FilterDropdown
        filterId="transactions-type"
        label="Type"
        icon={Tag}
        options={TYPE_OPTIONS}
        value={filters.entryType}
        onChange={(value) => filters.setEntryType(value as LedgerEntryType | null)}
        variant="ghost"
      />
      {carOptions.length > 1 && (
        <FilterDropdown
          filterId="transactions-car"
          label="Car"
          icon={Car}
          options={carOptions}
          value={filters.vehicleId ? String(filters.vehicleId) : null}
          onChange={(value) => filters.setVehicleId(value ? Number(value) : null)}
          variant="ghost"
        />
      )}
    </div>
  );
}
