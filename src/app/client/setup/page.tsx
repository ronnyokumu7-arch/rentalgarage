// src/app/client/setup/page.tsx
// Opened from the portal invite email: /client/setup?token=…&client_id=…&tenant_id=…
// Step 1: choose a password. Step 2: the normal sign-in carries on by itself
// (a code goes to the client's email), so the first sign-in proves the inbox.
"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { UserPlus } from "@phosphor-icons/react";
import AuthCard from "@/components/auth/AuthCard";
import AuthFooterLink from "@/components/auth/AuthFooterLink";
import FormAlert from "@/components/auth/FormAlert";
import NewPasswordFields from "@/components/auth/NewPasswordFields";
import SubmitButton from "@/components/auth/SubmitButton";
import SharedLoginFlow from "@/components/client-portal/login/SharedLoginFlow";
import InvalidLinkNotice from "@/components/partner/auth/InvalidLinkNotice";
import { useClientPortalSetup } from "@/hooks/client-portal/useClientPortalSetup";

const toId = (value: string | null) => {
  const id = value ? Number.parseInt(value, 10) : NaN;
  return Number.isInteger(id) && id > 0 ? id : null;
};

function PortalSetupContent() {
  const params = useSearchParams();
  const form = useClientPortalSetup(params.get("token"), toId(params.get("client_id")), toId(params.get("tenant_id")));

  if (form.done) {
    return (
      <AuthCard icon={UserPlus} title="Account Ready" subtitle="One last step: the code we've emailed you.">
        <div className="space-y-4">
          <FormAlert tone="success">Your password is set. You&apos;ll sign in with {form.done.email}.</FormAlert>
          <SharedLoginFlow preferTenantId={form.done.tenant_id} prefill={form.done} />
        </div>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      icon={UserPlus}
      title="Set Up Your Portal"
      subtitle="Choose a password. You'll sign in with your email, this password and a code we email you."
      footer={<AuthFooterLink prompt="Already set up?" href="/client/login" label="Sign in" />}
    >
      {!form.linkIsComplete ? (
        <InvalidLinkNotice
          message="This setup link is incomplete. Open the link from your invite email again, or ask your agency for a new one."
          action={{ href: "/client/login", label: "Go to sign in" }}
        />
      ) : (
        <form onSubmit={form.onSubmit} className="space-y-4">
          <NewPasswordFields
            password={form.password}
            onPasswordChange={form.setPassword}
            confirm={form.confirm}
            onConfirmChange={form.setConfirm}
            mismatch={form.mismatch}
            error={form.fieldErrors.password}
          />
          {form.error && <FormAlert tone="error">{form.error}</FormAlert>}
          <SubmitButton loading={form.submitting} loadingLabel="Setting up..." disabled={!form.isValid}>
            Set Password
          </SubmitButton>
        </form>
      )}
    </AuthCard>
  );
}

export default function ClientPortalSetupPage() {
  return (
    <Suspense fallback={null}>
      <PortalSetupContent />
    </Suspense>
  );
}
