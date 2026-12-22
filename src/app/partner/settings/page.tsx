// src/app/partner/settings/page.tsx
// The partner's account: who they are, where they're paid, and their password.
"use client";

import PortalPageHeader from "@/components/partner/shared/PortalPageHeader";
import PayoutDetailsCard from "@/components/partner/settings/PayoutDetailsCard";
import ProfileCard from "@/components/partner/settings/ProfileCard";
import ChangePasswordCard from "@/components/partner/settings/ChangePasswordCard";
import RememberedDevicesCard from "@/components/partner/settings/RememberedDevicesCard";
import AgencyCard from "@/components/partner/overview/AgencyCard";
import { usePartnerAuth } from "@/context/PartnerAuthProvider";
import { usePortalSummary } from "@/hooks/partner/portal/usePortalSummary";

export default function PartnerSettingsPage() {
  const { partner } = usePartnerAuth();
  const summary = usePortalSummary();
  if (!partner) return null; // PartnerContentGate only renders pages once signed in
  const agencyName = summary.data?.agency.name;

  return (
    <div className="space-y-8 pb-10">
      <PortalPageHeader title="Settings" description="Your account, where you're paid, and how you sign in." />
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-3">
        <div className="min-w-0 space-y-6">
          <ProfileCard partner={partner} agencyName={agencyName} />
          {summary.data && <AgencyCard agency={summary.data.agency} agreement={summary.data.agreement} />}
        </div>
        <div className="min-w-0 space-y-6 xl:col-span-2">
          <PayoutDetailsCard agency={summary.data?.agency} />
          <ChangePasswordCard />
          <RememberedDevicesCard />
        </div>
      </div>
    </div>
  );
}
