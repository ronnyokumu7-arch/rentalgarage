// src/app/partner/reset-password/page.tsx
// Opened from the reset email: /partner/reset-password?email=...&token=...
"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Key } from "@phosphor-icons/react";
import AuthCard from "@/components/auth/AuthCard";
import PartnerResetPasswordForm from "@/components/partner/auth/PartnerResetPasswordForm";

function PartnerResetPasswordContent() {
  const params = useSearchParams();
  return (
    <AuthCard
      icon={Key}
      title="Choose a New Password"
      subtitle="You'll be signed out on every device and can sign in with the new password."
    >
      <PartnerResetPasswordForm email={params.get("email") ?? ""} token={params.get("token") ?? ""} />
    </AuthCard>
  );
}

export default function PartnerResetPasswordPage() {
  return (
    <Suspense fallback={null}>
      <PartnerResetPasswordContent />
    </Suspense>
  );
}
