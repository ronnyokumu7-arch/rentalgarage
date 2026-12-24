// src/hooks/client-portal/useSharedLogin.ts
// The client portal sign-in (the only one): email + password → emailed code
// (skipped on a remembered device) → agency, when the same email and password
// open more than one. An agency's own link passes `preferTenantId` so that
// agency opens straight away; setup passes `prefill` to go straight to the code.
"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { useClientAuth } from "@/context/ClientAuthProvider";
import { useFormSubmission } from "@/hooks/useFormSubmission";
import { clientPortalLoginApi, rememberedDevice, type AgencyChoice } from "@/lib/api/clientPortalLogin";

export type SharedLoginStep = "credentials" | "code" | "agency" | "no-accounts";

const RESEND_WAIT_SECONDS = 30;

export interface SharedLoginOptions {
  /** The agency from the link: opened without asking when the account is there. */
  preferTenantId?: number | null;
  /** Just set up: sign in with these at once (the code step comes next). */
  prefill?: { email: string; password: string } | null;
}

export function useSharedLogin({ preferTenantId = null, prefill = null }: SharedLoginOptions = {}) {
  const { loginWithTicket } = useClientAuth();
  const submission = useFormSubmission();

  const [step, setStep] = useState<SharedLoginStep>("credentials");
  const [email, setEmail] = useState(prefill?.email ?? "");
  const [password, setPassword] = useState(prefill?.password ?? "");
  const [challengeId, setChallengeId] = useState("");
  const [sentMessage, setSentMessage] = useState("");
  const [code, setCode] = useState("");
  const [remember, setRemember] = useState(true);
  const [ticket, setTicket] = useState("");
  const [agencies, setAgencies] = useState<AgencyChoice[]>([]);
  const [tenantId, setTenantId] = useState<number | null>(null);
  const [resendIn, setResendIn] = useState(0);

  useEffect(() => {
    if (resendIn <= 0) return;
    const timer = setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendIn]);

  /** With the pass in hand: one agency signs straight in, several ask which. */
  const openAccounts = useCallback(
    async (pass: string, found: AgencyChoice[]) => {
      setPassword("");
      const preferred = found.find((a) => a.tenant_id === preferTenantId);
      if (found.length === 1 || preferred) {
        await loginWithTicket(pass, (preferred ?? found[0]).tenant_id);
        return;
      }
      setTicket(pass);
      setAgencies(found);
      setTenantId(null);
      setStep(found.length ? "agency" : "no-accounts");
    },
    [loginWithTicket, preferTenantId]
  );

  const start = useCallback(
    () =>
      submission.run(async () => {
        const result = await clientPortalLoginApi.start(email.trim(), password, rememberedDevice.get());
        if (result.status === "ready" && result.ticket) {
          await openAccounts(result.ticket, result.agencies ?? []);
          return;
        }
        setChallengeId(result.challenge_id ?? "");
        setSentMessage(result.message ?? "We've emailed you a code.");
        setCode("");
        setResendIn(RESEND_WAIT_SECONDS);
        setStep("code");
      }),
    [email, password, submission, openAccounts]
  );

  // Coming from setup: send the first code straight away (once).
  const autoStarted = useRef(false);
  useEffect(() => {
    if (!prefill || autoStarted.current) return;
    autoStarted.current = true;
    void start();
  }, [prefill, start]);

  const submitCredentials = (event: FormEvent) => {
    event.preventDefault();
    void start();
  };

  const resendCode = () => {
    if (resendIn > 0) return;
    void start();
  };

  const submitCode = (event: FormEvent) => {
    event.preventDefault();
    void submission.run(async () => {
      const result = await clientPortalLoginApi.verify(challengeId, code.trim(), remember);
      if (result.device_token) rememberedDevice.set(result.device_token);
      await openAccounts(result.ticket, result.agencies);
    });
  };

  const submitAgency = (event: FormEvent) => {
    event.preventDefault();
    if (tenantId === null) {
      submission.setError("Choose the agency you want to sign in to.");
      return;
    }
    void submission.run(() => loginWithTicket(ticket, tenantId));
  };

  const startOver = () => {
    submission.clearErrors();
    setStep("credentials");
    setPassword("");
    setChallengeId("");
    setSentMessage("");
    setCode("");
    setTicket("");
    setAgencies([]);
    setTenantId(null);
  };

  return {
    step,
    email,
    setEmail,
    password,
    setPassword,
    sentMessage,
    code,
    setCode: (value: string) => setCode(value.replace(/\D/g, "").slice(0, 6)),
    remember,
    setRemember,
    agencies,
    tenantId,
    setTenantId,
    resendIn,
    submitCredentials,
    resendCode,
    submitCode,
    submitAgency,
    startOver,
    submitting: submission.submitting,
    error: submission.error,
  };
}
