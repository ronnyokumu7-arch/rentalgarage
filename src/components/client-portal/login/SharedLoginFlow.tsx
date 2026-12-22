// src/components/client-portal/login/SharedLoginFlow.tsx
// The shared login link: phone/ID → emailed code → agency + password.
"use client";

import FormAlert from "@/components/auth/FormAlert";
import { useSharedLogin } from "@/hooks/client-portal/useSharedLogin";
import LoginAgencyStep from "./LoginAgencyStep";
import LoginCodeStep from "./LoginCodeStep";
import LoginIdentifierStep from "./LoginIdentifierStep";

export default function SharedLoginFlow() {
  const flow = useSharedLogin();

  switch (flow.step) {
    case "code":
      return (
        <LoginCodeStep
          sentMessage={flow.sentMessage}
          code={flow.code}
          onCodeChange={flow.setCode}
          onSubmit={flow.submitCode}
          onResend={flow.resendCode}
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
          password={flow.password}
          onPasswordChange={flow.setPassword}
          onSubmit={flow.submitPassword}
          onStartOver={flow.startOver}
          submitting={flow.submitting}
          error={flow.error}
        />
      );
    case "no-accounts":
      return (
        <div className="space-y-4">
          <FormAlert tone="warning">
            We couldn&apos;t find a portal account you can open with this email. Use the login link your agency
            sent you, or ask them to check your details.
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
        <LoginIdentifierStep
          identifier={flow.identifier}
          onIdentifierChange={flow.setIdentifier}
          onSubmit={flow.submitIdentifier}
          submitting={flow.submitting}
          error={flow.error}
        />
      );
  }
}
