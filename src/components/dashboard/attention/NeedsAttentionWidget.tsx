// src/components/dashboard/attention/NeedsAttentionWidget.tsx
// "Needs Attention" on the Dashboard (desktop and phone). Built like Recent
// Activity: header, a list that shows three and a half cards, category tabs in
// the footer. Opens on the most urgent category with items. Each category ends
// with a link to the full list, filtered by the same rule (lib/attention/rules).
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { format } from "date-fns";
import {
  WarningCircle,
  Clock,
  CalendarX,
  ShieldWarning,
  IdentificationCard,
  ArrowUUpLeft,
  Wrench,
  Speedometer,
  CheckCircle,
  CaretRight,
  CircleNotch,
  Coins,
  HourglassMedium,
  Receipt,
  Scroll,
} from "@phosphor-icons/react/ssr";
import type { NeedsAttentionData } from "@/hooks/dashboard/useNeedsAttention";
import { ATTENTION_FILTER, type AttentionKind } from "@/lib/attention/rules";
import { formatMoney } from "@/lib/fleet/constants";
import { MeasuredList, WidgetHeader, WidgetTabs, type WidgetTab } from "@/components/dashboard/WidgetParts";
import AttentionRow, { type AttentionRowProps } from "./AttentionRow";
import { km } from "@/lib/km";

type Row = AttentionRowProps & { key: string };

/** "2d 4h late", "3h 10m late", "25m late". */
function lateBy(minutes: number) {
  const hours = Math.floor(minutes / 60);
  if (hours >= 24) return `${Math.floor(hours / 24)}d ${hours % 24}h late`;
  if (hours > 0) return `${hours}h ${minutes % 60}m late`;
  return `${minutes}m late`;
}

/** "5m ago", "3h ago", "2d ago". */
function ago(iso: string) {
  const minutes = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60_000));
  if (minutes >= 1440) return `${Math.floor(minutes / 1440)}d ago`;
  if (minutes >= 60) return `${Math.floor(minutes / 60)}h ago`;
  return `${minutes}m ago`;
}

/** "3d ago", "Today", "in 5d". */
function whenExpires(daysLeft: number) {
  if (daysLeft < 0) return `${-daysLeft}d ago`;
  if (daysLeft === 0) return "Today";
  return `in ${daysLeft}d`;
}

const day = (iso: string | null | undefined) => (iso ? format(new Date(iso), "d MMM") : null);
const join = (...parts: (string | null | undefined | false)[]) => parts.filter(Boolean).join(" · ");

interface Category {
  id: AttentionKind;
  label: string;
  icon: typeof Clock;
  rows: Row[];
  /** "See all 4 in Bookings" */
  page: string;
  href: string;
}

function buildCategories(alerts: NeedsAttentionData): Category[] {
  return [
    {
      id: "late",
      label: "Late",
      icon: Clock,
      page: "Bookings",
      href: `/dashboard/bookings?status=${ATTENTION_FILTER.late}`,
      rows: alerts.lateReturns.map((b) => ({
        key: `late-${b.id}`,
        href: `/dashboard/bookings/${b.id}`,
        tone: "danger",
        icon: Clock,
        title: "Late return",
        urgency: lateBy(b.late_minutes),
        headline: b.client_name ?? "Client",
        detail: join(b.vehicle_name, b.vehicle_plate, `due ${format(new Date(b.due_at), "d MMM, HH:mm")}`),
        person: { phone: b.client_phone },
        callPhone: b.client_phone,
      })),
    },
    {
      id: "pickups",
      label: "Pickups",
      icon: CalendarX,
      page: "Bookings",
      href: `/dashboard/bookings?status=${ATTENTION_FILTER.pickups}`,
      rows: alerts.pickups.map((b) => ({
        key: `pickup-${b.id}`,
        href: `/dashboard/bookings/${b.id}`,
        tone: "warning",
        icon: CalendarX,
        title: "Trip not started",
        urgency: lateBy(b.late_minutes),
        headline: b.client_name ?? "Client",
        detail: join(b.vehicle_name, b.vehicle_plate, `pickup ${format(new Date(b.pickup_at), "d MMM, HH:mm")}`),
        person: { phone: b.client_phone },
        callPhone: b.client_phone,
      })),
    },
    {
      id: "reports",
      label: "Payments",
      icon: Receipt,
      page: "Payments",
      href: `/dashboard/financials?tab=payments&status=${ATTENTION_FILTER.reports}`,
      rows: alerts.reports.map((p) => ({
        key: `pay-${p.id}`,
        href: p.booking_id ? `/dashboard/bookings/${p.booking_id}` : "/dashboard/financials?tab=payments",
        tone: "warning",
        icon: Receipt,
        title: "Payment to check",
        urgency: ago(p.created_at),
        headline: formatMoney(Number(p.amount), p.currency_code),
        detail: join(p.reference, p.booking_number && `Booking ${p.booking_number}`),
        person: { name: p.client_name },
      })),
    },
    {
      id: "quotes",
      label: "Quotes",
      icon: Scroll,
      page: "Invoices",
      href: "/dashboard/financials?tab=invoices",
      rows: alerts.quotes.map((q) => ({
        key: `quote-${q.id}`,
        href: "/dashboard/financials?tab=invoices",
        tone: "info",
        icon: Scroll,
        title: "Quote accepted",
        urgency: `pickup ${day(q.pickup_at)}`,
        headline: q.client_name,
        detail: join(q.quotation_number, formatMoney(Number(q.amount_due), q.currency_code), "create the booking"),
        person: { phone: q.client_phone },
        callPhone: q.client_phone,
      })),
    },
    {
      id: "unconfirmed",
      label: "Unconfirmed",
      icon: HourglassMedium,
      page: "Bookings",
      href: `/dashboard/bookings?status=${ATTENTION_FILTER.unconfirmed}`,
      rows: alerts.unconfirmed.map((b) => ({
        key: `unc-${b.id}`,
        href: `/dashboard/bookings/${b.id}`,
        tone: "warning",
        icon: HourglassMedium,
        title: "Never confirmed",
        urgency: `pickup ${day(b.pickup_at)}`,
        headline: b.client_name ?? "Client",
        detail: join(b.vehicle_name, b.vehicle_plate, "car free for others"),
        person: { phone: b.client_phone },
        callPhone: b.client_phone,
      })),
    },
    {
      id: "insurance",
      label: "Insurance",
      icon: ShieldWarning,
      page: "Fleet",
      href: `/dashboard/fleet?status=${ATTENTION_FILTER.insurance}`,
      rows: alerts.insurance.map((v) => ({
        key: `ins-${v.id}`,
        href: `/dashboard/fleet/${v.id}`,
        tone: v.days_left < 0 ? "danger" : "warning",
        icon: ShieldWarning,
        title: v.days_left < 0 ? "Insurance expired" : "Insurance expiring",
        urgency: whenExpires(v.days_left),
        headline: v.plate_number,
        detail: join(v.vehicle_name, `${v.days_left < 0 ? "expired" : "expires"} ${day(v.expires_on)}`),
      })),
    },
    {
      id: "licences",
      label: "Licences",
      icon: IdentificationCard,
      page: "Clients",
      href: `/dashboard/clients?status=${ATTENTION_FILTER.licences}`,
      rows: alerts.licences.map((c) => {
        const expired = c.days_left < 0;
        const whose = c.whose === "driver" ? "Driver's licence" : "Licence";
        return {
          key: `dl-${c.id}`,
          href: `/dashboard/clients/${c.id}`,
          tone: c.booking_id !== null ? "danger" : "warning",
          icon: IdentificationCard,
          title: `${whose} ${expired ? "expired" : "expiring"}`,
          urgency: whenExpires(c.days_left),
          headline: c.client_name,
          detail: c.booking_number
            ? join(
                `${c.booking_number} ends ${day(c.booking_ends)}`,
                `${expired ? "expired" : "expires"} ${day(c.expires_on)}`
              )
            : `${expired ? "Expired" : "Expires"} ${day(c.expires_on)}`,
          person: { phone: c.client_phone },
        };
      }),
    },
    {
      id: "owed",
      label: "Owed",
      icon: Coins,
      page: "Clients",
      href: `/dashboard/clients?status=${ATTENTION_FILTER.owed}`,
      rows: alerts.owed.map((c) => ({
        key: `owed-${c.client_id}`,
        href: `/dashboard/clients/${c.client_id}`,
        tone: "danger",
        icon: Coins,
        title: "Payment overdue",
        urgency: "Past due",
        headline: formatMoney(c.overdue, "KES"),
        detail: c.owed > c.overdue ? `${formatMoney(c.owed, "KES")} owed in all` : null,
        person: { name: c.client_name, phone: c.client_phone },
        callPhone: c.client_phone,
      })),
    },
    {
      id: "refunds",
      label: "Refunds",
      icon: ArrowUUpLeft,
      page: "Bookings",
      href: `/dashboard/bookings?status=${ATTENTION_FILTER.refunds}`,
      rows: alerts.refundsOwed.map((r) => ({
        key: `ref-${r.booking_id}`,
        href: `/dashboard/bookings/${r.booking_id}`,
        tone: "warning",
        icon: ArrowUUpLeft,
        title: "Refund owed",
        urgency: "Pay back",
        headline: formatMoney(r.amount, r.currency_code),
        detail: r.booking_number ? `Booking ${r.booking_number}` : null,
        person: { name: r.client_name },
      })),
    },
    {
      id: "service",
      label: "Service",
      icon: Wrench,
      page: "Fleet",
      href: `/dashboard/fleet?status=${ATTENTION_FILTER.service}`,
      rows: alerts.serviceDue.map((v) => ({
        key: `svc-${v.id}`,
        href: `/dashboard/fleet/${v.id}`,
        tone: "warning",
        icon: v.km_over !== null ? Wrench : Speedometer,
        title: v.km_over !== null ? "Service due" : "Mileage needed",
        urgency: v.km_over !== null ? `${km(v.km_over)} over` : "After trip",
        headline: v.plate_number,
        detail: join(v.vehicle_name, v.km_over === null && "log the return mileage"),
      })),
    },
  ];
}

export default function NeedsAttentionWidget({ alerts }: { alerts: NeedsAttentionData }) {
  const categories = useMemo(() => buildCategories(alerts), [alerts]);
  const withItems = useMemo(() => categories.filter((c) => c.rows.length > 0), [categories]);

  const [active, setActive] = useState<AttentionKind | null>(null);
  // Opens on the most urgent category with items; moves on if that one empties.
  useEffect(() => {
    if (!withItems.length) return;
    if (!active || !withItems.some((c) => c.id === active)) setActive(withItems[0].id);
  }, [withItems, active]);

  const current = withItems.find((c) => c.id === active) ?? withItems[0];
  const total = alerts.totalCount;
  const tabs: WidgetTab<AttentionKind>[] = withItems.map((c) => ({
    id: c.id,
    label: c.label,
    icon: c.icon,
    count: c.rows.length,
  }));

  return (
    <section
      aria-label="Needs attention"
      className="flex flex-col overflow-hidden rounded-ui border border-surface-border bg-surface shadow-card"
    >
      <WidgetHeader
        icon={WarningCircle}
        title="Needs Attention"
        subtitle={
          alerts.loading
            ? "Checking bookings, clients and cars"
            : total > 0
              ? `${total} ${total === 1 ? "thing" : "things"} to sort out`
              : "All caught up"
        }
      />

      {alerts.loading ? (
        <div className="flex flex-col items-center justify-center py-12 text-ink-muted">
          <CircleNotch size={24} className="mb-3 animate-spin text-primary" aria-hidden="true" />
          <p className="text-sm font-medium">Checking...</p>
        </div>
      ) : !current ? (
        <div className="flex flex-col items-center justify-center px-6 py-10 text-center">
          <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-ui border border-success-border bg-success-bg">
            <CheckCircle size={22} className="text-success-text" aria-hidden="true" />
          </span>
          <p className="text-sm font-bold text-ink-primary">Nothing needs you right now.</p>
          <p className="mt-1 text-xs text-ink-muted">
            Late returns, missed pickups, payments to check, money owed, refunds, licences, insurance and service show
            here.
          </p>
        </div>
      ) : (
        <>
          <MeasuredList count={current.rows.length}>
            {current.rows.map(({ key, ...row }) => (
              <AttentionRow key={key} {...row} />
            ))}
          </MeasuredList>
          <Link
            href={current.href}
            className="group mx-3 mb-3 flex items-center justify-center gap-1 rounded-ui py-1.5 text-xs font-semibold text-primary transition-colors hover:bg-primary-subtle/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
          >
            See all {current.rows.length} in {current.page}
            <CaretRight
              size={12}
              weight="bold"
              aria-hidden="true"
              className="transition-transform group-hover:translate-x-0.5"
            />
          </Link>
          <WidgetTabs tabs={tabs} active={current.id} onChange={setActive} label="Category" />
        </>
      )}
    </section>
  );
}
