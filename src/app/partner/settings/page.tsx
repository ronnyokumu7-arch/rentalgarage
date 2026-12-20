// src/app/partner/settings/page.tsx
"use client";

import { GearSix } from "@phosphor-icons/react";
import PageHeader from "@/components/ui/PageHeader";
import AccountSummaryCard from "@/components/partner/settings/AccountSummaryCard";
import ChangePasswordCard from "@/components/partner/settings/ChangePasswordCard";
import { usePartnerAuth } from "@/context/PartnerAuthProvider";

export default function PartnerSettingsPage() {
  const { partner } = usePartnerAuth();
  if (!partner) return null; // PartnerContentGate only renders pages once signed in

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <PageHeader title="Settings" subtitle="Your account and sign-in security" icon={GearSix} />
      <AccountSummaryCard partner={partner} />
      <ChangePasswordCard />
    </div>
  );
}
