// src/app/partner/setup/page.tsx
// Opened from the invite email: /partner/setup?email=...&token=...
"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Handshake } from "@phosphor-icons/react";
import AuthCard from "@/components/auth/AuthCard";
import AuthFooterLink from "@/components/auth/AuthFooterLink";
import PartnerSetupForm from "@/components/partner/auth/PartnerSetupForm";

function PartnerSetupContent() {
  const params = useSearchParams();

  return (
    <AuthCard
      icon={Handshake}
      title="Activate Your Partner Account"
      subtitle="Choose a password to finish setting up your account."
      footer={<AuthFooterLink prompt="Already activated?" href="/partner/login" label="Sign in" />}
    >
      <PartnerSetupForm email={params.get("email") ?? ""} token={params.get("token") ?? ""} />
    </AuthCard>
  );
}

export default function PartnerSetupPage() {
  return (
    <Suspense fallback={null}>
      <PartnerSetupContent />
    </Suspense>
  );
}
