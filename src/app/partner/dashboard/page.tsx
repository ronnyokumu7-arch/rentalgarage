// src/app/partner/dashboard/page.tsx
"use client";

import { SquaresFour } from "@phosphor-icons/react";
import PageHeader from "@/components/ui/PageHeader";
import PartnerWelcomeCard from "@/components/partner/dashboard/PartnerWelcomeCard";
import { usePartnerAuth } from "@/context/PartnerAuthProvider";

export default function PartnerDashboardPage() {
  const { partner } = usePartnerAuth();
  const firstName = partner?.full_name.split(" ")[0];

  return (
    <div className="max-w-5xl mx-auto">
      <PageHeader
        title={firstName ? `Welcome, ${firstName}` : "Welcome"}
        subtitle="Your vehicles and earnings at a glance"
        icon={SquaresFour}
      />
      <PartnerWelcomeCard />
    </div>
  );
}
