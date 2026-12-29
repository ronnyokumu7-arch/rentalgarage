// src/components/partner/car/CarHealthCard.tsx
// Is anything due? Service mileage and insurance, at a glance.
import { Wrench, ShieldCheck, Heartbeat } from "@phosphor-icons/react";
import type { Icon } from "@phosphor-icons/react";
import StatusBadge from "@/components/ui/StatusBadge";
import PortalCard from "@/components/partner/shared/PortalCard";
import { INSURANCE_STATUS, SERVICE_STATUS, formatDay, km } from "@/lib/partner/format";
import type { StatusTone } from "@/lib/status";
import type { PortalCarDetail } from "@/lib/partner/types";

function HealthRow({
  icon: RowIcon,
  title,
  status,
  line,
  facts,
}: {
  icon: Icon;
  title: string;
  status: { label: string; tone: StatusTone };
  line: string;
  facts: { label: string; value: string }[];
}) {
  return (
    <div className="rounded-ui border border-surface-border p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <RowIcon size={20} weight="duotone" aria-hidden="true" className="text-primary" />
          <p className="font-semibold text-ink-primary">{title}</p>
        </div>
        <StatusBadge label={status.label} tone={status.tone} size="sm" />
      </div>
      <p className="mt-2 text-sm text-ink-muted">{line}</p>
      <dl className="mt-4 grid grid-cols-2 gap-4">
        {facts.map((f) => (
          <div key={f.label} className="min-w-0">
            <dt className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">{f.label}</dt>
            <dd className="mt-0.5 truncate text-sm font-bold tabular-nums text-ink-primary">{f.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export default function CarHealthCard({ car }: { car: PortalCarDetail }) {
  const service = SERVICE_STATUS[car.service_status];
  const insurance = INSURANCE_STATUS[car.insurance_status];
  return (
    <PortalCard
      icon={Heartbeat}
      title="Car health"
      description="What needs attention soon. Your agency books services."
    >
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <HealthRow
          icon={Wrench}
          title="Service"
          status={service}
          line={service.line}
          facts={[
            { label: "Mileage now", value: km(car.current_mileage) },
            { label: "Next service at", value: car.next_service_km ? km(car.next_service_km) : "Not set" },
          ]}
        />
        <HealthRow
          icon={ShieldCheck}
          title="Insurance"
          status={insurance}
          line={insurance.line}
          facts={[
            { label: "Policy number", value: car.insurance_number ?? "Not added" },
            { label: "Expires", value: car.insurance_expiry ? formatDay(car.insurance_expiry) : "Not added" },
          ]}
        />
      </div>
    </PortalCard>
  );
}
