// src/app/partner/confirm-email/page.tsx
// Opened from the email sent to a partner's new address: /partner/confirm-email#token=...
"use client";

import { EnvelopeSimpleOpen } from "@phosphor-icons/react";
import AuthCard from "@/components/auth/AuthCard";
import PartnerConfirmEmail from "@/components/partner/auth/PartnerConfirmEmail";

export default function PartnerConfirmEmailPage() {
  return (
    <AuthCard icon={EnvelopeSimpleOpen} title="Confirm Your New Email" subtitle="One click and you're done.">
      <PartnerConfirmEmail />
    </AuthCard>
  );
}
