// src/components/driver-profile/DriverInfoCards.tsx
// A driver's details, licence, and work & pay. Each pen opens its edit window.
import Link from "next/link";
import { Briefcase, IdentificationCard, SteeringWheel } from "@phosphor-icons/react";
import EditDetailsButton from "@/components/my-profile/EditDetailsButton";
import ProfileFact from "@/components/my-profile/ProfileFact";
import PortalCard from "@/components/partner/shared/PortalCard";
import StatusBadge from "@/components/ui/StatusBadge";
import { displayDate, displayPhone } from "@/lib/client-profile/format";
import { EMPLOYMENT_LABEL, PAY_MODE_LABEL } from "@/lib/driver-profile/labels";
import { DRIVER_LICENCE_WARNING_DAYS } from "@/lib/driver-profile/readiness";
import { formatMoney } from "@/lib/fleet/constants";
import { daysUntil } from "@/lib/vehicle-profile/readiness";
import type { Driver } from "@/lib/types";

const money = (v: number | string | null | undefined) =>
  v === null || v === undefined || v === "" ? null : formatMoney(Number(v));

export function DriverDetailsCard({ driver, onEdit }: { driver: Driver; onEdit?: () => void }) {
  const d = driver;
  return (
    <div id="details" className="scroll-mt-24">
      <PortalCard
        icon={IdentificationCard}
        title="Details"
        description="Who they are and how to reach them."
        action={onEdit ? <EditDetailsButton label="Edit details" onClick={onEdit} /> : undefined}
      >
        <dl className="divide-y divide-surface-border">
          <ProfileFact label="Name" value={d.full_name} />
          <ProfileFact label="Phone" value={displayPhone(d.phone)} />
          <ProfileFact label="Email" value={d.email} />
          <ProfileFact label="ID number" value={d.id_number} />
        </dl>
      </PortalCard>
    </div>
  );
}

export function DriverLicenceCard({ driver, onEdit }: { driver: Driver; onEdit?: () => void }) {
  const d = driver;
  const days = daysUntil(d.dl_expiry);
  return (
    <div id="licence" className="scroll-mt-24">
      <PortalCard
        icon={SteeringWheel}
        title="Driving licence"
        description="You're warned a month before it runs out."
        action={onEdit ? <EditDetailsButton label="Edit licence" onClick={onEdit} /> : undefined}
      >
        <dl className="divide-y divide-surface-border">
          <ProfileFact label="Licence number" value={d.dl_number} />
          <ProfileFact label="Issued" value={displayDate(d.dl_issued_date)} />
          <div className="flex items-center justify-between gap-4 py-3">
            <dt className="text-sm text-ink-muted">Valid until</dt>
            <dd className="flex items-center gap-2 text-sm">
              {days !== null && days < 0 && <StatusBadge label="Expired" tone="danger" size="sm" />}
              {days !== null && days >= 0 && days <= DRIVER_LICENCE_WARNING_DAYS && (
                <StatusBadge label={`${days} day${days === 1 ? "" : "s"} left`} tone="warning" size="sm" />
              )}
              <span className={d.dl_expiry ? "font-semibold text-ink-primary" : "text-ink-muted"}>
                {displayDate(d.dl_expiry) ?? "Not added"}
              </span>
            </dd>
          </div>
        </dl>
      </PortalCard>
    </div>
  );
}

export function DriverWorkCard({ driver, onEdit }: { driver: Driver; onEdit?: () => void }) {
  const d = driver;
  return (
    <div id="work" className="scroll-mt-24">
      <PortalCard
        icon={Briefcase}
        title="Work and pay"
        description="How they work with you and what you pay them."
        action={onEdit ? <EditDetailsButton label="Edit work and pay" onClick={onEdit} /> : undefined}
      >
        <dl className="divide-y divide-surface-border">
          <ProfileFact label="Works as" value={EMPLOYMENT_LABEL[d.employment_type]} />
          {d.employment_type === "client" && d.client_id && (
            <div className="flex items-center justify-between gap-4 py-3">
              <dt className="text-sm text-ink-muted">Drives for</dt>
              <dd>
                <Link
                  href={`/dashboard/clients/${d.client_id}`}
                  className="text-sm font-semibold text-primary hover:underline"
                >
                  Open their client
                </Link>
              </dd>
            </div>
          )}
          <ProfileFact label="Paid by" value={PAY_MODE_LABEL[d.pay_mode]} />
          <ProfileFact label="Daily fee" value={money(d.daily_fee)} />
          <ProfileFact label="Overtime, per hour" value={money(d.overtime_hourly_fee)} />
          <ProfileFact label="Night allowance" value={money(d.night_accommodation_fee)} />
          <ProfileFact label="Delivery commission" value={money(d.delivery_commission)} />
        </dl>
      </PortalCard>
    </div>
  );
}
