// src/lib/api/clientPortalLogin.ts
// Client-portal sign-in (email + password + emailed code), forgot/reset password and email confirmation.
import apiClient from "@/lib/api-client";
import type { PortalClient } from "@/lib/api/clients";

export interface AgencyChoice {
  tenant_id: number;
  name: string;
  logo_url: string | null;
}

export interface PortalLoginResult {
  access_token: string;
  token_type: string;
  client: PortalClient;
}

export interface LoginStartResult {
  /** "code_sent": enter the emailed code. "ready": this device is remembered. */
  status: "code_sent" | "ready";
  challenge_id?: string | null;
  ticket?: string | null;
  agencies?: AgencyChoice[] | null;
  message?: string | null;
}

export interface LoginVerifyResult {
  ticket: string;
  agencies: AgencyChoice[];
  device_token: string | null;
}

// Login steps show their own messages inline, so no toasts.
const quiet = { skipToast: true } as const;

/** A browser that proved a code and chose "remember" skips the code for 30 days. */
const DEVICE_KEY = "rm_client_device";

export const rememberedDevice = {
  get: (): string | null => (typeof window === "undefined" ? null : localStorage.getItem(DEVICE_KEY)),
  set: (token: string) => localStorage.setItem(DEVICE_KEY, token),
};

export const clientPortalLoginApi = {
  /** Step 1. Email + password. A code is emailed unless this device is remembered. */
  start: (email: string, password: string, device_token: string | null) =>
    apiClient
      .post<LoginStartResult>("/clients/login/start", { email, password, device_token }, quiet)
      .then((r) => r.data),

  /** Step 2. The emailed code; returns a short-lived pass and the matching agencies. */
  verify: (challenge_id: string, code: string, remember_device: boolean) =>
    apiClient
      .post<LoginVerifyResult>("/clients/login/verify", { challenge_id, code, remember_device }, quiet)
      .then((r) => r.data),

  /** Step 3. Open the chosen agency's account with the pass. A remembered device sends its
   *  token: the server checks it, and a valid one keeps the client signed in for 30 days (else 12 hours). */
  complete: (ticket: string, tenant_id: number) =>
    apiClient
      .post<PortalLoginResult>(
        "/clients/login/complete",
        { ticket, tenant_id, device_token: rememberedDevice.get() },
        quiet
      )
      .then((r) => r.data),

  /** "Forgot password": the same reply whether or not the email has an account. */
  forgotPassword: (email: string) =>
    apiClient
      .post<{ type: string; title: string; message: string }>("/clients/password/forgot", { email }, quiet)
      .then((r) => r.data),

  /** Set a new password from the emailed link. Signs the client out everywhere. */
  resetPassword: (email: string, token: string, new_password: string) =>
    apiClient
      .post<{ type: string; title: string; message: string }>(
        "/clients/password/reset",
        { email, token, new_password },
        quiet
      )
      .then((r) => r.data),

  /** Name and logo for an agency's own login link. */
  agencyBrand: (tenantId: number) =>
    apiClient
      .get<{ name: string; logo_url: string | null }>(`/clients/login/agency/${tenantId}`, quiet)
      .then((r) => r.data),
};

export const clientEmailApi = {
  /** Email a 6-digit code to the new address. Nothing is saved yet. */
  sendCode: (email: string) =>
    apiClient.post<{ message: string; email: string }>("/clients/me/email/code", { email }, quiet).then((r) => r.data),

  /** Save the new address once its code is entered. Returns the updated profile. */
  confirm: (code: string) =>
    apiClient.post<PortalClient>("/clients/me/email/confirm", { code }, quiet).then((r) => r.data),
};
