// src/components/client-portal/login/LoginCodeStep.tsx
// Shared login, step 2: the 6-digit code from the email.
import type { FormEvent } from "react";
import { Key } from "@phosphor-icons/react";
import AuthTextField from "@/components/auth/AuthTextField";
import FormAlert from "@/components/auth/FormAlert";
import SubmitButton from "@/components/auth/SubmitButton";

interface LoginCodeStepProps {
  sentMessage: string;
  code: string;
  onCodeChange: (value: string) => void;
  onSubmit: (event: FormEvent) => void;
  onResend: () => void;
  resendIn: number;
  onStartOver: () => void;
  submitting: boolean;
  error: string | null;
}

export default function LoginCodeStep({
  sentMessage,
  code,
  onCodeChange,
  onSubmit,
  onResend,
  resendIn,
  onStartOver,
  submitting,
  error,
}: LoginCodeStepProps) {
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <FormAlert tone="info">
        {sentMessage} Check your spam folder if it doesn&apos;t arrive.
      </FormAlert>

      <AuthTextField
        label="Sign-in Code"
        icon={Key}
        value={code}
        onChange={(e) => onCodeChange(e.target.value)}
        placeholder="6-digit code"
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="\d{6}"
        maxLength={6}
        className="tracking-[0.4em] font-semibold"
        autoFocus
        required
      />

      {error && <FormAlert tone="error">{error}</FormAlert>}

      <SubmitButton loading={submitting} loadingLabel="Checking..." disabled={code.length !== 6}>
        Continue
      </SubmitButton>

      <div className="flex items-center justify-between text-xs">
        <button type="button" onClick={onStartOver} className="text-ink-muted hover:text-ink-primary font-semibold">
          Use a different number
        </button>
        <button
          type="button"
          onClick={onResend}
          disabled={resendIn > 0 || submitting}
          className="text-primary font-semibold hover:underline disabled:text-ink-faint disabled:no-underline disabled:cursor-not-allowed"
        >
          {resendIn > 0 ? `Send a new code in ${resendIn}s` : "Send a new code"}
        </button>
      </div>
    </form>
  );
}
