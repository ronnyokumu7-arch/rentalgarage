// src/app/client/reset-password/page.tsx
// Opened from the reset email: /client/reset-password?email=...&token=...
"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Key } from "@phosphor-icons/react";
import AuthCard from "@/components/auth/AuthCard";
import ClientResetPasswordForm from "@/components/client-portal/auth/ClientResetPasswordForm";

function ClientResetPasswordContent() {
  const params = useSearchParams();
  return (
    <AuthCard
      icon={Key}
      title="Choose a New Password"
      subtitle="You'll be signed out on every device and can sign in with the new password."
    >
      <ClientResetPasswordForm email={params.get("email") ?? ""} token={params.get("token") ?? ""} />
    </AuthCard>
  );
}

export default function ClientResetPasswordPage() {
  return (
    <Suspense fallback={null}>
      <ClientResetPasswordContent />
    </Suspense>
  );
}
