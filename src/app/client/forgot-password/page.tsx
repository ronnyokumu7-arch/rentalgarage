// src/app/client/forgot-password/page.tsx
import { Key } from "@phosphor-icons/react/ssr";
import AuthCard from "@/components/auth/AuthCard";
import AuthFooterLink from "@/components/auth/AuthFooterLink";
import ClientForgotPasswordForm from "@/components/client-portal/auth/ClientForgotPasswordForm";

export default function ClientForgotPasswordPage() {
  return (
    <AuthCard
      icon={Key}
      title="Reset Your Password"
      subtitle="Enter the email you sign in with and we'll send you a reset link."
      footer={<AuthFooterLink prompt="Remembered it?" href="/client/login" label="Back to sign in" />}
    >
      <ClientForgotPasswordForm />
    </AuthCard>
  );
}
