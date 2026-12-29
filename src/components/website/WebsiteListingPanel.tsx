// src/components/website/WebsiteListingPanel.tsx
// Website → Cars: how many cars customers can see, and each hidden car with
// what to fix. Same rules as the website itself (app/website/service.py).
"use client";

import Link from "next/link";
import { CarProfile, CheckCircle, EyeSlash, PencilSimple } from "@phosphor-icons/react/ssr";
import EmptyState from "@/components/ui/EmptyState";
import SkeletonCard from "@/components/ui/SkeletonCard";
import type { HiddenReason } from "@/lib/api/agencyWebsite";
import { useWebsiteListing } from "@/hooks/website/useWebsiteListing";

const REASON: Record<HiddenReason, string> = {
  insurance_expired: "Insurance expired or missing",
  no_body_type: "Body type not set",
  no_seats: "Seats not set",
  no_daily_rate: "No daily rate",
  switched_off: "Turned off for the website",
  not_active: "Not active yet",
};
// Fixes that matter most first.
const ORDER: HiddenReason[] = [
  "insurance_expired",
  "no_body_type",
  "no_seats",
  "no_daily_rate",
  "not_active",
  "switched_off",
];

function Tile({
  tone,
  icon: Icon,
  value,
  label,
}: {
  tone: "success" | "warning";
  icon: typeof CheckCircle;
  value: number;
  label: string;
}) {
  const look =
    tone === "success"
      ? "border-success-border bg-success-bg text-success-text"
      : "border-warning-border bg-warning-bg text-warning-text";
  return (
    <div className={`flex items-center gap-3 rounded-ui border p-4 ${look}`}>
      <Icon size={28} weight="duotone" aria-hidden="true" />
      <div>
        <p className="font-display text-2xl font-bold leading-none tabular-nums">{value}</p>
        <p className="mt-1 text-sm font-medium">{label}</p>
      </div>
    </div>
  );
}

export default function WebsiteListingPanel() {
  const { data, loading } = useWebsiteListing();

  if (loading || !data) {
    return (
      <div className="grid gap-4 sm:grid-cols-2">
        <SkeletonCard />
        <SkeletonCard />
      </div>
    );
  }

  const hidden = data.cars
    .filter((c) => c.reasons.length > 0)
    .sort((a, b) => ORDER.indexOf(a.reasons[0]) - ORDER.indexOf(b.reasons[0]) || a.make.localeCompare(b.make));

  return (
    <section className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2">
        <Tile
          tone="success"
          icon={CheckCircle}
          value={data.listed}
          label={data.listed === 1 ? "car on your website" : "cars on your website"}
        />
        <Tile
          tone="warning"
          icon={EyeSlash}
          value={data.hidden}
          label={data.hidden === 1 ? "car hidden" : "cars hidden"}
        />
      </div>

      <p className="text-sm text-ink-muted max-w-3xl">
        Customers see one card per make, model and seats, with how many are free for their dates. Plates are never
        shown. A car appears once it has a body type, seats, a daily rate and valid insurance; changes show on the
        website within a minute.
      </p>

      {hidden.length === 0 ? (
        <EmptyState icon={CarProfile} title="Every car is on your website" description="Nothing to fix." />
      ) : (
        <ul className="divide-y divide-surface-border rounded-ui border border-surface-border bg-surface">
          {hidden.map((car) => (
            <li key={car.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-ink-primary">
                  {car.make} {car.model}{" "}
                  <span className="ml-1 font-mono text-xs font-medium text-ink-muted">{car.plate_number}</span>
                </p>
                <p className="text-sm text-warning-text">{car.reasons.map((r) => REASON[r]).join(" · ")}</p>
              </div>
              <Link
                href={`/dashboard/fleet/${car.id}`}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
              >
                <PencilSimple size={14} aria-hidden="true" /> Fix
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
