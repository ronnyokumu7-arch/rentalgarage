// src/components/client-portal/login/AgencyLinkLoginForm.tsx
// Login through an agency's own link: phone or ID number + password.
"use client";

import { IdentificationCard } from "@phosphor-icons/react";
import AuthTextField from "@/components/auth/AuthTextField";
import FormAlert from "@/components/auth/FormAlert";
import PasswordField from "@/components/auth/PasswordField";
import SubmitButton from "@/components/auth/SubmitButton";
import { useAgencyLinkLogin } from "@/hooks/client-portal/useAgencyLinkLogin";
import AgencyBadge from "./AgencyBadge";

interface AgencyLinkLoginFormProps {
  tenantId: number;
  agencyName: string | null;
  logoUrl: string | null;
  /** Leave this agency's shortcut and use the shared login instead. */
  onUseAnotherAccount?: () => void;
}

export default function AgencyLinkLoginForm({
  tenantId,
  agencyName,
  logoUrl,
  onUseAnotherAccount,
}: AgencyLinkLoginFormProps) {
  const form = useAgencyLinkLogin(tenantId);

  return (
    <form onSubmit={form.onSubmit} className="space-y-4">
      <AgencyBadge name={agencyName ?? `Agency #${tenantId}`} logoUrl={logoUrl} />

      <AuthTextField
        label="Phone Number or ID Number"
        icon={IdentificationCard}
        value={form.identifier}
        onChange={(e) => form.setIdentifier(e.target.value)}
        placeholder="e.g. 0712 345 678 or ID number"
        autoComplete="username"
        required
      />

      <PasswordField
        label="Password"
        value={form.password}
        onChange={(e) => form.setPassword(e.target.value)}
        placeholder="Enter your password"
        autoComplete="current-password"
        required
      />

      {form.error && <FormAlert tone="error">{form.error}</FormAlert>}

      <SubmitButton loading={form.submitting} loadingLabel="Signing in...">
        Sign In
      </SubmitButton>

      {onUseAnotherAccount && (
        <p className="text-center text-xs text-ink-subtle">
          Not with this agency?{" "}
          <button type="button" onClick={onUseAnotherAccount} className="text-primary font-semibold hover:underline">
            Sign in another way
          </button>
        </p>
      )}
    </form>
  );
}
