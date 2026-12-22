// src/components/client-portal/login/LoginIdentifierStep.tsx
// Shared login, step 1: phone or ID number.
import type { FormEvent } from "react";
import { IdentificationCard } from "@phosphor-icons/react";
import AuthTextField from "@/components/auth/AuthTextField";
import FormAlert from "@/components/auth/FormAlert";
import SubmitButton from "@/components/auth/SubmitButton";

interface LoginIdentifierStepProps {
  identifier: string;
  onIdentifierChange: (value: string) => void;
  onSubmit: (event: FormEvent) => void;
  submitting: boolean;
  error: string | null;
}

export default function LoginIdentifierStep({
  identifier,
  onIdentifierChange,
  onSubmit,
  submitting,
  error,
}: LoginIdentifierStepProps) {
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <AuthTextField
        label="Phone Number or ID Number"
        icon={IdentificationCard}
        value={identifier}
        onChange={(e) => onIdentifierChange(e.target.value)}
        placeholder="e.g. 0712 345 678 or ID number"
        autoComplete="username"
        minLength={3}
        required
        hint="We'll email a sign-in code to the address on your account."
      />

      {error && <FormAlert tone="error">{error}</FormAlert>}

      <SubmitButton loading={submitting} loadingLabel="Sending code...">
        Continue
      </SubmitButton>

      <p className="text-center text-xs text-ink-subtle">
        No email on your account? Use the login link your agency sent you.
      </p>
    </form>
  );
}
