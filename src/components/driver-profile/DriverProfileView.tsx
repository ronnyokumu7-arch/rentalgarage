// src/components/driver-profile/DriverProfileView.tsx
// The agency's page for one driver: who they are, how ready they are, their trips,
// documents and pay. Pieces live in this folder; logic in hooks/driver-profile.
"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ListChecks } from "@phosphor-icons/react";
import ReviewVerificationModal from "@/components/client/ReviewVerificationModal";
import DriverActionsBar, { DriverActionsMenu } from "@/components/driver-profile/DriverActionsBar";
import DriverConfirmModals from "@/components/driver-profile/DriverConfirmModals";
import DriverDocumentsCard from "@/components/driver-profile/DriverDocumentsCard";
import DriverEditModal from "@/components/driver-profile/DriverEditModal";
import { DriverDetailsCard, DriverLicenceCard, DriverWorkCard } from "@/components/driver-profile/DriverInfoCards";
import DriverKeyNumbers from "@/components/driver-profile/DriverKeyNumbers";
import DriverNotices from "@/components/driver-profile/DriverNotices";
import DriverProfileHero from "@/components/driver-profile/DriverProfileHero";
import DriverTripsCard from "@/components/driver-profile/DriverTripsCard";
import ChecklistCard from "@/components/my-profile/ChecklistCard";
import { useDriverActions } from "@/hooks/driver-profile/useDriverActions";
import { useDriverEdit } from "@/hooks/driver-profile/useDriverEdit";
import { useDriverProfile } from "@/hooks/driver-profile/useDriverProfile";
import { driverReadiness } from "@/lib/driver-profile/readiness";

export default function DriverProfileView({ driverId }: { driverId: number }) {
  const { driver, setDriver, trips, missing, reload } = useDriverProfile(driverId);
  const edit = useDriverEdit(driver, setDriver);
  const actions = useDriverActions(driver, setDriver);
  const [reviewing, setReviewing] = useState(false);

  if (missing) {
    return (
      <div className="mx-auto max-w-md py-16 text-center">
        <p className="text-lg font-semibold text-ink-primary">We couldn&apos;t find this driver</p>
        <p className="mt-1 text-sm text-ink-muted">They may belong to another agency, or the link is wrong.</p>
        <Link
          href="/dashboard/drivers"
          className="mt-4 inline-block text-sm font-semibold text-primary hover:underline"
        >
          Back to drivers
        </Link>
      </div>
    );
  }
  if (!driver) {
    return (
      <div
        className="h-72 animate-pulse rounded-ui border border-surface-border bg-surface"
        aria-label="Loading driver"
      />
    );
  }

  const readiness = driverReadiness(driver);
  const canEdit = !driver.is_archived;

  return (
    <div className="space-y-6 pb-10">
      <Link
        href="/dashboard/drivers"
        className="inline-flex items-center gap-2 text-sm font-semibold text-ink-secondary hover:text-primary"
      >
        <ArrowLeft size={16} weight="bold" aria-hidden="true" />
        Drivers
      </Link>

      <DriverProfileHero
        driver={driver}
        readiness={readiness}
        actions={<DriverActionsBar driver={driver} actions={actions} onReview={() => setReviewing(true)} />}
        phoneMenu={<DriverActionsMenu driver={driver} actions={actions} onReview={() => setReviewing(true)} />}
      />
      <DriverNotices driver={driver} actions={actions} onReview={() => setReviewing(true)} />
      <DriverKeyNumbers trips={trips} />

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-3">
        <div className="min-w-0 space-y-6">
          <DriverDetailsCard driver={driver} onEdit={canEdit ? () => edit.open("details") : undefined} />
          <DriverLicenceCard driver={driver} onEdit={canEdit ? () => edit.open("licence") : undefined} />
          <DriverWorkCard driver={driver} onEdit={canEdit ? () => edit.open("work") : undefined} />
        </div>
        <div className="min-w-0 space-y-6 xl:col-span-2">
          <ChecklistCard
            id="ready"
            icon={ListChecks}
            title="Ready to drive"
            description="What you need on file before sending them out."
            items={readiness.items}
          />
          <DriverDocumentsCard driver={driver} />
          <DriverTripsCard trips={trips} />
        </div>
      </div>

      <DriverEditModal form={edit} />
      <DriverConfirmModals name={driver.full_name.split(" ")[0]} actions={actions} />
      <ReviewVerificationModal
        isOpen={reviewing}
        onClose={() => setReviewing(false)}
        personId={driver.id}
        personType="driver"
        onSuccess={reload}
      />
    </div>
  );
}
