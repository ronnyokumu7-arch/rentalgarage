// src/components/client-portal/login/LoginCredentialsStep.tsx
// Sign-in, step 1: email and password.
import type { FormEvent } from "react";
import { Envelope } from "@phosphor-icons/react";
import AuthFooterLink from "@/components/auth/AuthFooterLink";
import AuthTextField from "@/components/auth/AuthTextField";
import FormAlert from "@/components/auth/FormAlert";
import PasswordField from "@/components/auth/PasswordField";
import SubmitButton from "@/components/auth/SubmitButton";

interface LoginCredentialsStepProps {
  email: string;
  onEmailChange: (value: string) => void;
  password: string;
  onPasswordChange: (value: string) => void;
  onSubmit: (event: FormEvent) => void;
  submitting: boolean;
  error: string | null;
}

export default function LoginCredentialsStep({
  email,
  onEmailChange,
  password,
  onPasswordChange,
  onSubmit,
  submitting,
  error,
}: LoginCredentialsStepProps) {
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <AuthTextField
        label="Email Address"
        icon={Envelope}
        type="email"
        value={email}
        onChange={(e) => onEmailChange(e.target.value)}
        placeholder="you@example.com"
        autoComplete="email"
        autoFocus
        required
      />

      <PasswordField
        label="Password"
        value={password}
        onChange={(e) => onPasswordChange(e.target.value)}
        placeholder="Your portal password"
        autoComplete="current-password"
        required
      />

      {error && <FormAlert tone="error">{error}</FormAlert>}

      <SubmitButton loading={submitting} loadingLabel="Checking...">
        Continue
      </SubmitButton>

      <div className="text-center text-xs">
        <AuthFooterLink href="/client/forgot-password" label="Forgot password?" />
      </div>
    </form>
  );
}
