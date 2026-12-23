// src/app/partner/dashboard/page.tsx
// Overview: payout first, then cars, then recent money and the agency.
"use client";

import { useMemo } from "react";
import SkeletonCard from "@/components/ui/SkeletonCard";
import CarCard from "@/components/partner/cars/CarCard";
import SignContractBanner from "@/components/partner/contract/SignContractBanner";
import AgencyCard from "@/components/partner/overview/AgencyCard";
import NotStartedHero from "@/components/partner/overview/NotStartedHero";
import OverviewHeader from "@/components/partner/overview/OverviewHeader";
import PayoutDetailsBanner from "@/components/partner/overview/PayoutDetailsBanner";
import OverviewStats from "@/components/partner/overview/OverviewStats";
import PayoutHero from "@/components/partner/overview/PayoutHero";
import RecentActivity from "@/components/partner/overview/RecentActivity";
import PortalRetry from "@/components/partner/shared/PortalRetry";
import PortalSection from "@/components/partner/shared/PortalSection";
import { usePartnerAuth } from "@/context/PartnerAuthProvider";
import { payoutDetailsMissing, usePortalPayoutDetails } from "@/hooks/partner/portal/usePortalPayoutDetails";
import { usePortalContracts } from "@/hooks/partner/portal/usePortalContracts";
import { usePortalCars } from "@/hooks/partner/portal/usePortalCars";
import { usePortalSummary } from "@/hooks/partner/portal/usePortalSummary";
import { payMix } from "@/lib/partner/pay";

const CARS_ON_OVERVIEW = 3;

export default function PartnerOverviewPage() {
  const { partner } = usePartnerAuth();
  const summary = usePortalSummary();
  const cars = usePortalCars();
  const { toSign } = usePortalContracts();
  const payoutDetails = usePortalPayoutDetails();

  const plateFor = useMemo(() => {
    const plates = new Map((cars.data ?? []).map((c) => [c.vehicle_id, c.plate_number]));
    return (id: number | null) => (id ? (plates.get(id) ?? null) : null);
  }, [cars.data]);

  const data = summary.data;

  return (
    <div className="space-y-8 pb-10">
      <OverviewHeader firstName={partner?.full_name.split(" ")[0]} agencyName={data?.agency.name} />

      {toSign && <SignContractBanner contract={toSign} agencyName={data?.agency.name} />}
      {payoutDetailsMissing(payoutDetails.data) && data?.agreement?.status !== "ended" && (
        <PayoutDetailsBanner agencyName={data?.agency.name} />
      )}

      {summary.isPending ? (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
          <SkeletonCard variant="card" rows={5} className="xl:col-span-2" />
          <SkeletonCard variant="card" rows={4} />
        </div>
      ) : summary.isError || !data ? (
        <PortalRetry what="your payout" onRetry={() => void summary.refetch()} />
      ) : (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
          <div className="min-w-0 xl:col-span-2">
            {data.statement ? (
              <PayoutHero statement={data.statement} mix={payMix(data)} monthlyPay={data.monthly_pay} />
            ) : (
              <NotStartedHero agreement={data.agreement} agencyName={data.agency.name} />
            )}
          </div>
          <AgencyCard agency={data.agency} agreement={data.agreement} />
        </div>
      )}

      <PortalSection
        title="Your cars"
        description="Where they are and what they've earned this cycle."
        link={
          (cars.data?.length ?? 0) > CARS_ON_OVERVIEW ? { href: "/partner/cars", label: "See all cars" } : undefined
        }
      >
        {cars.isPending ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            <SkeletonCard variant="card" rows={3} />
            <SkeletonCard variant="card" rows={3} />
            <SkeletonCard variant="card" rows={3} />
          </div>
        ) : cars.isError ? (
          <PortalRetry what="your cars" onRetry={() => void cars.refetch()} />
        ) : cars.data.length === 0 ? (
          <p className="rounded-ui border border-dashed border-surface-border-strong bg-surface px-6 py-10 text-center text-sm text-ink-muted">
            Your cars will appear here once your agency links them to your account.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {cars.data.slice(0, CARS_ON_OVERVIEW).map((car) => (
              <CarCard key={car.vehicle_id} car={car} />
            ))}
          </div>
        )}
      </PortalSection>

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-3">
        <div className="min-w-0 xl:col-span-2">
          <PortalSection
            title="Recent activity"
            description="Your latest earnings and payouts."
            link={{ href: "/partner/earnings", label: "All earnings" }}
          >
            <RecentActivity plateFor={plateFor} />
          </PortalSection>
        </div>
        {data && (
          <PortalSection title="At a glance">
            <OverviewStats summary={data} />
          </PortalSection>
        )}
      </div>
    </div>
  );
}
