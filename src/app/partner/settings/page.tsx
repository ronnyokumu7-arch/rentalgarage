// src/app/partner/settings/page.tsx
// The partner's account: who they are, how safe it is, where they're paid,
// and how they sign in.
"use client";

import PayoutDetailsCard from "@/components/partner/settings/PayoutDetailsCard";
import ProfileCard from "@/components/partner/settings/ProfileCard";
import PartnerProfileHero from "@/components/partner/settings/PartnerProfileHero";
import ChangePasswordCard from "@/components/partner/settings/ChangePasswordCard";
import RememberedDevicesCard from "@/components/partner/settings/RememberedDevicesCard";
import AgencyCard from "@/components/partner/overview/AgencyCard";
import ProtectionCard from "@/components/my-profile/ProtectionCard";
import SignInActivityCard from "@/components/my-profile/SignInActivityCard";
import { usePartnerAuth } from "@/context/PartnerAuthProvider";
import { usePortalSummary } from "@/hooks/partner/portal/usePortalSummary";
import { useAccountProtection } from "@/hooks/my-profile/useAccountProtection";
import { useSignInHistory } from "@/hooks/my-profile/useSignInHistory";
import { partnerAuthApi } from "@/lib/api/partnerAuth";

export default function PartnerSettingsPage() {
  const { partner } = usePartnerAuth();
  const summary = usePortalSummary();
  const history = useSignInHistory(partnerAuthApi.signIns);
  const protection = useAccountProtection({
    emailVerified: Boolean(partner?.email_verified),
    passwordChangedAt: partner?.password_changed_at,
    failedThisWeek: history.failedThisWeek,
    historyLoaded: !history.loading,
  });
  if (!partner) return null; // PartnerContentGate only renders pages once signed in
  const agencyName = summary.data?.agency.name;

  return (
    <div className="space-y-6 pb-10">
      <PartnerProfileHero partner={partner} agencyName={agencyName} protection={protection} />
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-3">
        <div className="min-w-0 space-y-6">
          <ProfileCard partner={partner} agencyName={agencyName} />
          <ProtectionCard protection={protection} />
          {summary.data && <AgencyCard agency={summary.data.agency} agreement={summary.data.agreement} />}
        </div>
        <div className="min-w-0 space-y-6 xl:col-span-2">
          <SignInActivityCard history={history} />
          <PayoutDetailsCard agency={summary.data?.agency} />
          <ChangePasswordCard />
          <RememberedDevicesCard />
        </div>
      </div>
    </div>
  );
}
