// src/components/dashboard/UnifiedActivityCard.tsx
// One entry in an activity feed (Financials overview, Dashboard). Reads top to
// bottom: what happened and when, the headline (amount, contract or booking number), a
// detail line, then who it's about. The whole card opens the record.
"use client";

import { useRouter } from "next/navigation";
import {
  Money as Banknote,
  CheckCircle as CheckCircle2,
  Warning as AlertTriangle,
  Handshake,
  Calendar,
  Truck,
  UserPlus,
  Receipt,
  Car,
  CaretRight as ChevronRight,
  User,
  ShieldWarning as ShieldAlert,
  Speedometer,
  FileX as FileWarning,
  Signature,
  XCircle,
  CalendarPlus,
  Flag,
} from "@phosphor-icons/react/ssr";
import type { Icon } from "@phosphor-icons/react";
import StatusBadge from "@/components/ui/StatusBadge";
import { LABEL_PILL } from "@/components/ui/labelStyle";
import { displayPhone } from "@/lib/phone";
import type { StatusTone } from "@/lib/status";
import PersonName from "@/components/ui/PersonName";

export interface ActivityData {
  id: number | string;
  type: string;
  title: string;
  /** The main line, e.g. "KES 5,000.00" or "Contract CT-0012". */
  headline?: string;
  /** The line under it, e.g. "M-Pesa · Ref QWE123". */
  detail?: string;
  description?: string;
  amount?: number | string | null;
  reference?: string;
  timestamp: string;
  // Deep-link data
  link: string;
  // User/Client data
  client_name?: string;
  client_phone?: string;
  // Optional: extra metadata (e.g., "3 Days")
  meta?: string;
  // ✅ Priority from backend (1=Low, 2=Normal, 3=High, 4=Critical)
  priority?: number;
}

interface UnifiedActivityCardProps {
  activity: ActivityData;
  onCardClick?: (activity: ActivityData) => void;
}

/** Colour family per kind of event (brand tones only). */
const TONE: Record<string, StatusTone> = {
  payment_received: "success",
  invoice_paid: "success",
  booking_confirmed: "success",
  contract_sent: "brand",
  contract_signed: "brand",
  booking_created: "brand",
  create_booking: "brand",
  booking_active: "info",
  booking_completed: "success",
  booking_cancelled: "danger",
  booking_no_show: "warning",
  booking_awaiting_mileage: "warning",
  booking_extend: "info",
  extend_booking: "info",
  booking_reduce: "neutral",
  booking_reschedule: "neutral",
  booking_ended_early: "warning",
  client_added: "brand",
  create_client: "brand",
  invoice_overdue: "danger",
  payment_failed: "danger",
  dl_expired: "danger",
  vehicle_insurance_expiring: "danger",
  vehicle_returned: "warning",
  trip_overdue: "warning",
  pickup_not_started: "warning",
  trip_start_undone: "neutral",
  trip_ending_today: "warning",
  vehicle_rented: "info",
  mileage_due: "info",
};

const ICON: Record<string, Icon> = {
  payment_received: Banknote,
  invoice_paid: Banknote,
  contract_sent: Handshake,
  contract_signed: Signature,
  invoice_overdue: AlertTriangle,
  booking_confirmed: CheckCircle2,
  vehicle_returned: Truck,
  client_added: UserPlus,
  create_client: UserPlus,
  payment_failed: AlertTriangle,
  booking_created: Calendar,
  create_booking: Calendar,
  booking_active: Car,
  booking_completed: Flag,
  booking_cancelled: XCircle,
  booking_no_show: XCircle,
  booking_awaiting_mileage: Speedometer,
  booking_extend: CalendarPlus,
  extend_booking: CalendarPlus,
  booking_reduce: Calendar,
  booking_reschedule: Calendar,
  booking_ended_early: Flag,
  vehicle_rented: Car,
  dl_expired: ShieldAlert,
  vehicle_insurance_expiring: FileWarning,
  trip_overdue: AlertTriangle,
  pickup_not_started: AlertTriangle,
  trip_start_undone: Calendar,
  trip_ending_today: AlertTriangle,
  mileage_due: Speedometer,
};

/** Money events whose amount is the headline when none is given. */
const MONEY_TYPES = ["payment_received", "invoice_paid", "invoice_overdue", "payment_failed"];

const formatTimeAgo = (date: Date) => {
  const diffInSeconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffInSeconds < 60) return "Just now";
  if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
  if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
  if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)}d ago`;
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
};

const formatAmount = (amount: number | string) =>
  typeof amount === "number" ? `KES ${amount.toLocaleString()}` : amount;

export default function UnifiedActivityCard({ activity, onCardClick }: UnifiedActivityCardProps) {
  const router = useRouter();
  const isCritical = activity.priority === 4;
  const tone: StatusTone = isCritical ? "danger" : (TONE[activity.type] ?? "neutral");
  const TypeIcon = ICON[activity.type] ?? Receipt;
  // "High" only flags alerts; a payment or a signed contract is good news.
  const isAlert = tone === "danger" || tone === "warning";
  const isHigh = activity.priority === 3 && !isCritical && isAlert;

  const headline =
    activity.headline ??
    (MONEY_TYPES.includes(activity.type) && activity.amount != null ? formatAmount(activity.amount) : undefined);
  const detail = activity.detail || activity.meta || activity.description || undefined;
  const when = new Date(activity.timestamp);
  const hasWhen = !Number.isNaN(when.getTime());

  const open = () => (onCardClick ? onCardClick(activity) : router.push(activity.link));

  return (
    <div
      onClick={open}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          open();
        }
      }}
      role="button"
      tabIndex={0}
      className={`group flex cursor-pointer gap-3 rounded-ui border bg-surface p-3 transition-colors hover:bg-surface-hover/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 ${
        isCritical ? "border-danger-border hover:border-danger" : "border-surface-border hover:border-primary/40"
      }`}
    >
      <span
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-ui border ${LABEL_PILL[tone]} ${
          isCritical ? "animate-pulse" : ""
        }`}
      >
        <TypeIcon size={16} aria-hidden="true" />
      </span>

      <div className="min-w-0 flex-1">
        {/* What happened, and when */}
        <div className="flex items-center justify-between gap-2">
          <span className="flex min-w-0 items-center gap-1.5">
            <span
              className={`truncate ${
                headline ? "text-xs font-semibold text-ink-muted" : "text-sm font-bold text-ink-primary"
              }`}
            >
              {activity.title}
            </span>
            {isCritical && <StatusBadge label="Critical" tone="danger" size="sm" className="shrink-0" />}
            {isHigh && <StatusBadge label="High" tone="warning" size="sm" className="shrink-0" />}
          </span>
          {hasWhen && (
            <time
              dateTime={when.toISOString()}
              title={when.toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}
              className="shrink-0 text-2xs font-medium text-ink-subtle"
            >
              {formatTimeAgo(when)}
            </time>
          )}
        </div>

        {headline && <p className="mt-0.5 truncate text-sm font-bold text-ink-primary">{headline}</p>}
        {detail && <p className="mt-0.5 truncate text-xs text-ink-muted">{detail}</p>}

        {/* Who it's about */}
        {(activity.client_name || activity.client_phone) && (
          <p className="mt-1.5 flex min-w-0 items-center gap-1.5 text-xs">
            <User size={12} className="shrink-0 text-ink-subtle" aria-hidden="true" />
            {activity.client_name && (
              <span className="truncate font-semibold text-ink-secondary">
                <PersonName name={activity.client_name} />
              </span>
            )}
            {activity.client_phone && (
              <span className="shrink-0 text-ink-muted">
                {activity.client_name ? "· " : ""}
                {displayPhone(activity.client_phone)}
              </span>
            )}
          </p>
        )}
      </div>

      <ChevronRight
        size={14}
        weight="bold"
        aria-hidden="true"
        className="shrink-0 self-center text-ink-subtle transition-[color,translate] group-hover:translate-x-0.5 group-hover:text-primary"
      />
    </div>
  );
}
