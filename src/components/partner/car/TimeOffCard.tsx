// src/components/partner/car/TimeOffCard.tsx
// Time off: the owner asks the agency to keep the car free for their own use or a service.
"use client";

import { CalendarX } from "@phosphor-icons/react";
import SkeletonCard from "@/components/ui/SkeletonCard";
import PortalCard from "@/components/partner/shared/PortalCard";
import TimeOffForm from "@/components/partner/car/TimeOffForm";
import TimeOffList from "@/components/partner/car/TimeOffList";
import { usePortalTimeOff } from "@/hooks/partner/portal/usePortalTimeOff";

interface Props {
  vehicleId: number;
  /** Monthly cars: what a personal-use day costs. Null on a daily car (nothing is charged). */
  personalPrice: string | null;
}

export default function TimeOffCard({ vehicleId, personalPrice }: Props) {
  const timeOff = usePortalTimeOff(vehicleId);
  const requests = timeOff.list.data ?? [];

  return (
    <PortalCard
      icon={CalendarX}
      title="Time off"
      description="Need the car, or want it serviced? Ask your agency to keep it free."
      footer={
        timeOff.list.isPending ? (
          <SkeletonCard variant="list" rows={2} />
        ) : requests.length > 0 ? (
          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-subtle">Your requests</p>
            <TimeOffList requests={requests} cancelling={timeOff.cancelling} onCancel={timeOff.cancel} />
          </div>
        ) : null
      }
    >
      <TimeOffForm ask={timeOff.ask} asking={timeOff.asking} personalPrice={personalPrice} />
    </PortalCard>
  );
}
