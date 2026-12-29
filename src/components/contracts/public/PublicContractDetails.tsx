// src/components/contracts/public/PublicContractDetails.tsx
"use client";

import { Calendar, Car, User, Money as Banknote, UserCircle } from "@phosphor-icons/react/ssr";
import { brand } from "@/lib/brand";
import type { ContractPrice, PublicContractView } from "@/lib/types";
import { displayPhone } from "@/lib/phone";

interface Props {
  contract: PublicContractView;
}

const formatDate = (dateStr: string) => {
  if (!dateStr) return "—";
  return new Date(dateStr)
    .toLocaleDateString("en-GB", { day: "numeric", month: "numeric", year: "2-digit" });
};

const numberToWords = (value: number): string => {
  const smallNumbers = [
    "zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine",
    "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen",
    "seventeen", "eighteen", "nineteen",
  ];
  const tens = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];

  if (value < 20) return smallNumbers[value];
  if (value < 100) {
    return `${tens[Math.floor(value / 10)]}${value % 10 ? `-${smallNumbers[value % 10]}` : ""}`;
  }
  if (value < 1000) {
    const remainder = value % 100;
    return `${smallNumbers[Math.floor(value / 100)]} hundred${remainder ? ` and ${numberToWords(remainder)}` : ""}`;
  }

  const scales = [
    { value: 1_000_000_000_000, name: "trillion" },
    { value: 1_000_000_000, name: "billion" },
    { value: 1_000_000, name: "million" },
    { value: 1_000, name: "thousand" },
  ];
  const scale = scales.find(({ value: scaleValue }) => value >= scaleValue);
  if (!scale) return String(value);

  const remainder = value % scale.value;
  return `${numberToWords(Math.floor(value / scale.value))} ${scale.name}${remainder ? `${remainder < 100 ? " and " : " "}${numberToWords(remainder)}` : ""}`;
};

const getRentalDuration = (startDate: string, endDate: string, billableDays?: number | null) => {
  const duration = billableDays || Math.round(
    (new Date(endDate).getTime() - new Date(startDate).getTime()) / 86_400_000,
  );
  if (Number.isNaN(duration)) return "—";

  const days = Math.max(1, duration);
  const words = numberToWords(days);
  return `${words[0].toUpperCase()}${words.slice(1)} (${days}) ${days === 1 ? "day" : "days"}`;
};

export default function PublicContractDetails({ contract }: Props) {
  // ✅ MILESTONE 2: Driver assignment check
  const hasDriver = !!(contract.driver_name);

  return (
    <div className="p-4 sm:p-8">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-8">
        
        {/* Client Info */}
        <DetailSection
          title="Client Details"
          icon={<User size={18} aria-hidden="true" />}
          primary={contract.client_name}
          secondary={displayPhone(contract.client_phone) || "—"}
        />

        {/* Vehicle Info */}
        <DetailSection
          title="Vehicle Details"
          icon={<Car size={18} aria-hidden="true" />}
          primary={`${contract.vehicle_make} ${contract.vehicle_model}`}
          secondary={contract.vehicle_plate}
        />

        {/* ✅ MILESTONE 2: Driver Details (only when assigned) */}
        {hasDriver && (
          <DetailSection
            title="Assigned Driver"
            icon={<UserCircle size={18} aria-hidden="true" />}
            primary={contract.driver_name!}
            secondary={displayPhone(contract.driver_phone) || "—"}
            tertiary={contract.driver_dl_number ? `DL ${contract.driver_dl_number}` : undefined}
          />
        )}

        {/* Dates */}
        <DetailSection
          title="Rental Period"
          icon={<Calendar size={18} aria-hidden="true" />}
          primary={getRentalDuration(contract.start_date, contract.end_date, contract.billable_days)}
          secondary={`${formatDate(contract.start_date)} → ${formatDate(contract.end_date)}`}
        />

        {/* Financials */}
        <DetailSection
          title="Total Amount"
          icon={<Banknote size={18} aria-hidden="true" />}
          primary={`${contract.currency_code} ${Number(contract.total_amount).toLocaleString()}`}
          secondary="Total contract value"
        />
      </div>

      {contract.price && <PriceBreakdown price={contract.price} />}
    </div>
  );
}

const amount = (value: string) => Number(value).toLocaleString("en-US", { maximumFractionDigits: 2 });

/** How the total adds up: the same lines the contract PDF prints. */
function PriceBreakdown({ price }: { price: ContractPrice }) {
  const row = "flex items-baseline justify-between gap-4 py-2.5 text-sm";
  const ink = brand.colors.ink;
  return (
    <div className="mt-6 border-t pt-5 sm:mt-8" style={{ borderColor: brand.colors.light.surfaceBorder }}>
      <h3 className="mb-1 text-xs font-bold uppercase tracking-wider" style={{ color: ink.subtle }}>
        Price ({price.currency})
      </h3>
      <dl data-contract-price>
        {price.lines.map((line) => (
          <div key={line.label} className={row}>
            <dt style={{ color: ink.muted }}>
              {line.label}
              {line.detail ? `, ${line.detail}` : ""}
            </dt>
            <dd className="shrink-0 tabular-nums" style={{ color: ink.primary }}>{amount(line.amount)}</dd>
          </div>
        ))}
        {Number(price.discount) > 0 && (
          <div className={row}>
            <dt style={{ color: ink.muted }}>
              Discount{price.discount_reason ? ` (${price.discount_reason})` : ""}
            </dt>
            <dd className="shrink-0 tabular-nums" style={{ color: ink.primary }}>-{amount(price.discount)}</dd>
          </div>
        )}
        <div className={`${row} border-t font-bold`} style={{ borderColor: brand.colors.light.surfaceBorder, color: ink.primary }}>
          <dt>Total</dt>
          <dd className="shrink-0 tabular-nums">{amount(price.total)}</dd>
        </div>
        {Number(price.deposit) > 0 && (
          <div className={row}>
            <dt style={{ color: ink.muted }}>Refundable deposit, separate from the total</dt>
            <dd className="shrink-0 tabular-nums" style={{ color: ink.primary }}>{amount(price.deposit)}</dd>
          </div>
        )}
      </dl>
    </div>
  );
}

// Reusable detail card — ✅ ALL colors from brand system (public page = always light, theme-immune)
function DetailSection({ 
  title, 
  icon, 
  primary, 
  secondary,
  tertiary 
}: { 
  title: string; 
  icon: React.ReactNode; 
  primary: string; 
  secondary: string;
  tertiary?: string;
}) {
  return (
    <div className="space-y-2 sm:space-y-4">
      {/* ✅ Micro-label: brand ink.subtle (lighter than body text for hierarchy) */}
      <h3 
        className="text-xs font-bold uppercase tracking-wider"
        style={{ color: brand.colors.ink.subtle }}
      >
        {title}
      </h3>
      <div className="flex items-start gap-3">
        {/* ✅ Icon chip: warm surface bg + muted icon color */}
        <div 
          className="p-2 rounded-ui shrink-0"
          style={{ 
            background: brand.colors.light.surfaceWarm, 
            color: brand.colors.ink.muted 
          }}
        >
          {icon}
        </div>
        <div>
          {/* ✅ Primary value: brand ink.primary (highest contrast for key data) */}
          <p 
            className="text-sm font-bold"
            style={{ color: brand.colors.ink.primary }}
          >
            {primary}
          </p>
          {/* ✅ Secondary: brand ink.muted (supporting info) */}
          <p 
            className="text-xs"
            style={{ color: brand.colors.ink.muted }}
          >
            {secondary}
          </p>
          {tertiary && (
            <p 
              className="text-xs font-mono"
              style={{ color: brand.colors.ink.muted }}
            >
              {tertiary}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
