// src/components/search/SearchResultRow.tsx
"use client";

import Link from "next/link";
import {
  User as UserIcon,
  CalendarDots as CalendarDays,
  Car,
  Phone,
  Envelope as Mail,
  CaretRight as ChevronRight,
  ArrowRight,
} from "@phosphor-icons/react/ssr";
import type { ClientResult, BookingResult, VehicleResult, PageResult } from "@/hooks/useGlobalSearch";
import StatusBadge from "@/components/ui/StatusBadge";
import { BOOKING_STATUS, VEHICLE_STATUS, statusOf } from "@/lib/status";
import { memberEmail } from "@/lib/team/memberEmail";
import { displayPhone } from "@/lib/phone";
import PersonName from "@/components/ui/PersonName";

const formatDateShort = (dateStr: string): string => {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
};

/* ──────────────────────────────────────────────────────────────────────
   Shared flat-row shell — matches the dropdown rows exactly.
   No card chrome; relies on parent Section for border-radius.
────────────────────────────────────────────────────────────────────── */

const ROW_CLASS =
  "group flex items-center gap-3 px-4 py-3 transition-colors " +
  "hover:bg-[var(--color-surface-hover)] active:bg-[var(--color-surface-active)] " +
  "focus-visible:outline-none focus-visible:bg-[var(--color-surface-hover)]";

const ICON_TILE_CLASS = "w-8 h-8 rounded-ui flex items-center justify-center flex-shrink-0 border transition-colors";

const CHEVRON_CLASS =
  "text-[var(--color-ink-subtle)] group-hover:text-[var(--color-primary)] group-hover:translate-x-0.5 transition-all flex-shrink-0";

/* ──────────────────────────────────────────────────────────────────────
   Page row
────────────────────────────────────────────────────────────────────── */

export function PageResultRow({ result }: { result: PageResult }) {
  const Icon = result.icon;
  return (
    <Link href={result.href} className={ROW_CLASS}>
      <div className={`${ICON_TILE_CLASS} bg-[var(--color-primary-subtle)] border-[var(--color-primary-muted)]`}>
        <Icon size={14} className="text-[var(--color-primary)]" aria-hidden="true" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-[var(--color-ink)] truncate">{result.label}</p>
        {result.description && (
          <p className="text-xs text-[var(--color-ink-muted)] truncate mt-0.5">{result.description}</p>
        )}
      </div>
      <ArrowRight size={14} className={CHEVRON_CLASS} aria-hidden="true" />
    </Link>
  );
}

/* ──────────────────────────────────────────────────────────────────────
   Client row
────────────────────────────────────────────────────────────────────── */

export function ClientResultRow({ result }: { result: ClientResult }) {
  return (
    <Link href={`/dashboard/clients/${result.id}`} className={ROW_CLASS}>
      <div className={`${ICON_TILE_CLASS} bg-[var(--color-primary-subtle)] border-[var(--color-primary-muted)]`}>
        <UserIcon size={14} className="text-[var(--color-primary)]" aria-hidden="true" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-sm font-semibold text-[var(--color-ink)] truncate">
            <PersonName name={result.full_name} />
          </span>
          <StatusBadge {...result.status_info} size="sm" />
        </div>
        <div className="flex items-center gap-2 mt-0.5 flex-wrap text-xs text-[var(--color-ink-muted)]">
          {result.phone && (
            <span className="flex items-center gap-1">
              <Phone size={10} aria-hidden="true" />
              <span className="truncate">{displayPhone(result.phone)}</span>
            </span>
          )}
          {memberEmail(result.email) && (
            <span className="flex items-center gap-1">
              <Mail size={10} aria-hidden="true" />
              <span className="truncate">{result.email}</span>
            </span>
          )}
          {result.id_number && <span className="font-mono">ID {result.id_number}</span>}
        </div>
      </div>
      <ChevronRight size={14} className={CHEVRON_CLASS} aria-hidden="true" />
    </Link>
  );
}

/* ──────────────────────────────────────────────────────────────────────
   Booking row
────────────────────────────────────────────────────────────────────── */

export function BookingResultRow({ result }: { result: BookingResult }) {
  return (
    <Link href={`/dashboard/bookings/${result.id}`} className={ROW_CLASS}>
      <div className={`${ICON_TILE_CLASS} bg-[var(--color-primary-subtle)] border-[var(--color-primary-muted)]`}>
        <CalendarDays size={14} className="text-[var(--color-primary)]" aria-hidden="true" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-sm font-semibold text-[var(--color-ink)] truncate">
            {result.booking_number ?? `BK-${result.id}`}
          </span>
          <StatusBadge {...statusOf(BOOKING_STATUS, result.status)} size="sm" />
        </div>
        <div className="flex items-center gap-2 mt-0.5 flex-wrap text-xs text-[var(--color-ink-muted)]">
          {result.client_name && (
            <span className="truncate font-semibold text-[var(--color-ink)]">
              <PersonName name={result.client_name} />
            </span>
          )}
          {result.vehicle_plate && <span className="font-mono truncate">{result.vehicle_plate}</span>}
          {result.vehicle_name && <span className="truncate">{result.vehicle_name}</span>}
          <span>
            {formatDateShort(result.start_date)} → {formatDateShort(result.end_date)}
          </span>
        </div>
      </div>
      <ChevronRight size={14} className={CHEVRON_CLASS} aria-hidden="true" />
    </Link>
  );
}

/* ──────────────────────────────────────────────────────────────────────
   Vehicle row
────────────────────────────────────────────────────────────────────── */

export function VehicleResultRow({ result }: { result: VehicleResult }) {
  return (
    <Link href={`/dashboard/fleet/${result.id}`} className={ROW_CLASS}>
      <div className={`${ICON_TILE_CLASS} bg-[var(--color-primary-subtle)] border-[var(--color-primary-muted)]`}>
        <Car size={14} className="text-[var(--color-primary)]" aria-hidden="true" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-sm font-semibold text-[var(--color-ink)] truncate">
            {result.make} {result.model}
          </span>
          <StatusBadge {...statusOf(VEHICLE_STATUS, result.status)} size="sm" />
        </div>
        <div className="flex items-center gap-2 mt-0.5 flex-wrap text-xs text-[var(--color-ink-muted)]">
          <span className="font-mono font-semibold text-[var(--color-ink)]">{result.plate_number}</span>
          <span className="tabular-nums">{result.current_mileage} km</span>
        </div>
      </div>
      <ChevronRight size={14} className={CHEVRON_CLASS} aria-hidden="true" />
    </Link>
  );
}
