// src/components/client-portal/auth/ClientForgotPasswordForm.tsx
"use client";

import { Envelope } from "@phosphor-icons/react";
import AuthTextField from "@/components/auth/AuthTextField";
import FormAlert from "@/components/auth/FormAlert";
import SubmitButton from "@/components/auth/SubmitButton";
import { useClientForgotPassword } from "@/hooks/client-portal/useClientForgotPassword";

export default function ClientForgotPasswordForm() {
  const form = useClientForgotPassword();

  if (form.sentMessage) {
    return (
      <FormAlert tone="success">
        {form.sentMessage} The link expires in 1 hour. Check your spam folder if it doesn&apos;t arrive.
      </FormAlert>
    );
  }

  return (
    <form onSubmit={form.onSubmit} className="space-y-4">
      <AuthTextField
        label="Email Address"
        icon={Envelope}
        type="email"
        value={form.email}
        onChange={(e) => form.setEmail(e.target.value)}
        placeholder="you@example.com"
        autoComplete="email"
        autoFocus
        required
        error={form.fieldErrors.email}
      />
      {form.error && <FormAlert tone="error">{form.error}</FormAlert>}
      <SubmitButton loading={form.submitting} loadingLabel="Sending...">
        Send Reset Link
      </SubmitButton>
    </form>
  );
}
