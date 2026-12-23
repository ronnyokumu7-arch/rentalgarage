// src/components/client-portal/profile/EmailCard.tsx
// The portal email: shown here, added or changed only after its code is confirmed.
"use client";

import { useState } from "react";
import { Envelope, Key } from "@phosphor-icons/react";
import AuthTextField from "@/components/auth/AuthTextField";
import FormAlert from "@/components/auth/FormAlert";
import SubmitButton from "@/components/auth/SubmitButton";
import Modal from "@/components/ui/Modal";
import { useEmailChange } from "@/hooks/client-portal/useEmailChange";

export default function EmailCard({ email }: { email: string | null }) {
  const [open, setOpen] = useState(false);
  const change = useEmailChange();

  const close = () => {
    setOpen(false);
    change.reset();
  };

  return (
    <section
      id="email"
      className="bg-surface rounded-ui border border-surface-border shadow-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 scroll-mt-6"
    >
      <div className="flex items-center gap-4 min-w-0">
        <div className="w-10 h-10 rounded-ui bg-primary-muted flex items-center justify-center shrink-0">
          <Envelope size={20} className="text-primary" weight="bold" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <h3 className="font-bold text-ink-primary font-display text-base">Email Address</h3>
          <p className="text-sm text-ink-primary font-medium truncate">{email ?? "No email yet"}</p>
          <p className="text-xs text-ink-muted mt-0.5">
            {email
              ? "Lets you sign in from anywhere with a code sent to this address."
              : "Add one to sign in from anywhere, without your agency's link."}
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="btn-outline px-4 py-2 rounded-ui text-sm font-semibold shrink-0"
      >
        {email ? "Change Email" : "Add Email"}
      </button>

      <Modal
        open={open}
        onClose={close}
        title={email ? "Change Email" : "Add Email"}
        subtitle="We'll send a 6-digit code to the new address to make sure it's yours."
        size="sm"
      >
        {change.step === "done" ? (
          <div className="space-y-4">
            <FormAlert tone="success">Your email is confirmed and saved.</FormAlert>
            <div className="flex justify-end">
              <button type="button" onClick={close} className="btn-primary px-4 py-2 rounded-ui text-sm font-semibold">
                Done
              </button>
            </div>
          </div>
        ) : change.step === "code" ? (
          <form onSubmit={change.confirm} className="space-y-4">
            <FormAlert tone="info">{change.sentMessage}</FormAlert>
            <AuthTextField
              label="Confirmation Code"
              icon={Key}
              value={change.code}
              onChange={(e) => change.setCode(e.target.value)}
              placeholder="6-digit code"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="\d{6}"
              maxLength={6}
              className="tracking-[0.4em] font-semibold"
              autoFocus
              required
            />
            {change.error && <FormAlert tone="error">{change.error}</FormAlert>}
            <SubmitButton loading={change.submitting} loadingLabel="Confirming..." disabled={change.code.length !== 6}>
              Confirm Email
            </SubmitButton>
            <div className="flex items-center justify-between text-xs">
              <button
                type="button"
                onClick={change.backToEmail}
                className="text-ink-muted hover:text-ink-primary font-semibold"
              >
                Use a different email
              </button>
              <button
                type="button"
                onClick={() => change.sendCode()}
                disabled={change.submitting}
                className="text-primary font-semibold hover:underline disabled:text-ink-faint"
              >
                Send a new code
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={change.sendCode} className="space-y-4">
            <AuthTextField
              label="New Email Address"
              icon={Envelope}
              type="email"
              value={change.email}
              onChange={(e) => change.setEmail(e.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              maxLength={255}
              autoFocus
              required
            />
            {change.error && <FormAlert tone="error">{change.error}</FormAlert>}
            <SubmitButton loading={change.submitting} loadingLabel="Sending code...">
              Send Code
            </SubmitButton>
          </form>
        )}
      </Modal>
    </section>
  );
}
