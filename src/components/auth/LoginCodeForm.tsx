// src/components/auth/LoginCodeForm.tsx
// Second sign-in step: the 6-digit code emailed after the right password.
"use client";

import type { ReactNode } from "react";
import { ShieldCheck } from "@phosphor-icons/react";
import AuthTextField from "@/components/auth/AuthTextField";
import FormAlert from "@/components/auth/FormAlert";
import SubmitButton from "@/components/auth/SubmitButton";
import type { LoginCodeFormState } from "@/hooks/auth/useLoginCodeForm";

interface LoginCodeFormProps {
  form: LoginCodeFormState;
  sentTo: string;
  expiresInMinutes: number;
  onStartOver: () => void;
  /** Shown between the code field and the button, e.g. a "Remember me" choice. */
  children?: ReactNode;
}

export default function LoginCodeForm({ form, sentTo, expiresInMinutes, onStartOver, children }: LoginCodeFormProps) {
  return (
    <form onSubmit={form.onSubmit} className="space-y-4">
      <FormAlert tone="info">
        We emailed a 6-digit code to <strong>{sentTo}</strong>. It expires in {expiresInMinutes} minutes.
      </FormAlert>

      <AuthTextField
        label="Sign-in code"
        icon={ShieldCheck}
        value={form.code}
        onChange={(e) => form.onCodeChange(e.target.value)}
        placeholder="123456"
        inputMode="numeric"
        autoComplete="one-time-code"
        autoFocus
        maxLength={7}
        required
      />

      {children}

      {form.error && <FormAlert tone="error">{form.error}</FormAlert>}
      {form.resent && !form.error && (
        <FormAlert tone="success">A new code is on its way. Use the latest email.</FormAlert>
      )}

      <SubmitButton loading={form.submitting} loadingLabel="Checking..." disabled={!form.ready}>
        Verify and Sign In
      </SubmitButton>

      <div className="flex items-center justify-between text-xs">
        <button
          type="button"
          onClick={() => void form.onResend()}
          disabled={form.resending}
          className="font-semibold text-primary hover:underline disabled:opacity-50"
        >
          {form.resending ? "Sending..." : "Send a new code"}
        </button>
        <button type="button" onClick={onStartOver} className="font-semibold text-ink-muted hover:underline">
          Use a different account
        </button>
      </div>
    </form>
  );
}
