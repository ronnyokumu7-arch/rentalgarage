// src/app/partner/forgot-password/page.tsx
import { Key } from "@phosphor-icons/react/ssr";
import AuthCard from "@/components/auth/AuthCard";
import AuthFooterLink from "@/components/auth/AuthFooterLink";
import PartnerForgotPasswordForm from "@/components/partner/auth/PartnerForgotPasswordForm";

export default function PartnerForgotPasswordPage() {
  return (
    <AuthCard
      icon={Key}
      title="Reset Your Password"
      subtitle="Enter your account email and we'll send you a reset link."
      footer={<AuthFooterLink prompt="Remembered it?" href="/partner/login" label="Back to sign in" />}
    >
      <PartnerForgotPasswordForm />
    </AuthCard>
  );
}
