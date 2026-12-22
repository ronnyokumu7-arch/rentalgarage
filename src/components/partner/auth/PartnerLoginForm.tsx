// src/components/partner/auth/PartnerLoginForm.tsx
"use client";

import Link from "next/link";
import { Envelope } from "@phosphor-icons/react";
import AuthTextField from "@/components/auth/AuthTextField";
import PasswordField from "@/components/auth/PasswordField";
import FormAlert from "@/components/auth/FormAlert";
import SubmitButton from "@/components/auth/SubmitButton";
import { usePartnerLoginForm } from "@/hooks/partner/usePartnerLoginForm";
import PartnerCodeStep from "./PartnerCodeStep";

export default function PartnerLoginForm({ redirectTo }: { redirectTo?: string | null }) {
  const form = usePartnerLoginForm(redirectTo);

  if (form.challenge) {
    return (
      <PartnerCodeStep
        challenge={form.challenge}
        resendCode={form.resendCode}
        onStartOver={form.startOver}
        redirectTo={redirectTo}
      />
    );
  }

  return (
    <form onSubmit={form.onSubmit} className="space-y-4">
      <AuthTextField
        label="Email"
        icon={Envelope}
        type="email"
        value={form.email}
        onChange={(e) => form.setEmail(e.target.value)}
        placeholder="you@example.com"
        autoComplete="email"
        required
      />
      <div>
        <PasswordField
          label="Password"
          value={form.password}
          onChange={(e) => form.setPassword(e.target.value)}
          placeholder="Enter your password"
          autoComplete="current-password"
          maxLength={128}
          required
        />
        <div className="mt-2 text-right">
          <Link href="/partner/forgot-password" className="text-xs text-primary font-semibold hover:underline">
            Forgot password?
          </Link>
        </div>
      </div>

      {form.error && <FormAlert tone="error">{form.error}</FormAlert>}

      <SubmitButton loading={form.submitting} loadingLabel="Signing in...">
        Sign In
      </SubmitButton>
    </form>
  );
}
