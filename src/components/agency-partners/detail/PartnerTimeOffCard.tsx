// src/components/agency-partners/detail/PartnerTimeOffCard.tsx
// Days the partner asked to keep their cars free. Approved days block every booking.
"use client";

import { CalendarX } from "@phosphor-icons/react";
import StatusBadge from "@/components/ui/StatusBadge";
import EmptyState from "@/components/ui/EmptyState";
import SectionCard from "@/components/ui/SectionCard";
import SkeletonCard from "@/components/ui/SkeletonCard";
import TimeOffRow from "@/components/agency-partners/detail/TimeOffRow";
import type { PartnerDialogs } from "@/hooks/agency-partners/usePartnerDialogs";
import { usePartnerTimeOff } from "@/hooks/agency-partners/usePartnerTimeOff";

export default function PartnerTimeOffCard({ partnerId, dialogs }: { partnerId: number; dialogs: PartnerDialogs }) {
  const { requests, waiting, loading, failed, retry } = usePartnerTimeOff(partnerId);

  return (
    <SectionCard
      title="Time off"
      subtitle="Days the partner asked to keep a car free. Approved days can't be booked."
      icon={CalendarX}
      actions={waiting > 0 ? <StatusBadge label={`${waiting} waiting`} tone="warning" size="sm" /> : undefined}
    >
      {loading ? (
        <SkeletonCard variant="list" rows={2} />
      ) : failed ? (
        <EmptyState
          compact
          icon={CalendarX}
          title="Couldn't load time off"
          description="Check your connection and try again."
          action={
            <button type="button" onClick={retry} className="btn-primary rounded-ui px-3 py-1.5 text-xs font-semibold">
              Try again
            </button>
          }
        />
      ) : requests.length === 0 ? (
        <EmptyState
          compact
          icon={CalendarX}
          title="No requests"
          description="When the partner needs a car for themselves or wants it serviced, their request shows here."
        />
      ) : (
        <ul className="-my-3 divide-y divide-surface-border">
          {requests.map((r) => (
            <TimeOffRow key={r.id} request={r} dialogs={dialogs} />
          ))}
        </ul>
      )}
    </SectionCard>
  );
}
