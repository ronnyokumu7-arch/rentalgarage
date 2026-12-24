// src/components/client-portal/login/SharedLoginFlow.tsx
// The client portal sign-in: email + password → emailed code → agency (if several).
"use client";

import FormAlert from "@/components/auth/FormAlert";
import { useSharedLogin, type SharedLoginOptions } from "@/hooks/client-portal/useSharedLogin";
import LoginAgencyStep from "./LoginAgencyStep";
import LoginCodeStep from "./LoginCodeStep";
import LoginCredentialsStep from "./LoginCredentialsStep";

export default function SharedLoginFlow(options: SharedLoginOptions = {}) {
  const flow = useSharedLogin(options);

  switch (flow.step) {
    case "code":
      return (
        <LoginCodeStep
          sentMessage={flow.sentMessage}
          code={flow.code}
          onCodeChange={flow.setCode}
          onSubmit={flow.submitCode}
          onResend={flow.resendCode}
          remember={flow.remember}
          onRememberChange={flow.setRemember}
          resendIn={flow.resendIn}
          onStartOver={flow.startOver}
          submitting={flow.submitting}
          error={flow.error}
        />
      );
    case "agency":
      return (
        <LoginAgencyStep
          agencies={flow.agencies}
          tenantId={flow.tenantId}
          onTenantChange={flow.setTenantId}
          onSubmit={flow.submitAgency}
          onStartOver={flow.startOver}
          submitting={flow.submitting}
          error={flow.error}
        />
      );
    case "no-accounts":
      return (
        <div className="space-y-4">
          <FormAlert tone="warning">
            We couldn&apos;t find a portal account you can open with these details. Ask your agency to check the email
            on your account, or to send you a new invite.
          </FormAlert>
          <p className="text-center text-xs">
            <button type="button" onClick={flow.startOver} className="text-primary font-semibold hover:underline">
              Start again
            </button>
          </p>
        </div>
      );
    default:
      return (
        <LoginCredentialsStep
          email={flow.email}
          onEmailChange={flow.setEmail}
          password={flow.password}
          onPasswordChange={flow.setPassword}
          onSubmit={flow.submitCredentials}
          submitting={flow.submitting}
          error={flow.error}
        />
      );
  }
}
