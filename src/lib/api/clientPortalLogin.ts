// src/lib/api/clientPortalLogin.ts
// Shared client-portal login (email code) and email confirmation.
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

// Login steps show their own messages inline, so no toasts.
const quiet = { skipToast: true } as const;

export const clientPortalLoginApi = {
  /** Step 1. Always answers the same way, registered or not. */
  start: (login_identifier: string) =>
    apiClient
      .post<{ challenge_id: string; message: string }>("/clients/login/start", { login_identifier }, quiet)
      .then((r) => r.data),

  /** Step 2. The emailed code; returns a short-lived pass and the matching agencies. */
  verify: (challenge_id: string, code: string) =>
    apiClient
      .post<{ ticket: string; agencies: AgencyChoice[] }>("/clients/login/verify", { challenge_id, code }, quiet)
      .then((r) => r.data),

  /** Step 3. The chosen agency's password. */
  complete: (ticket: string, tenant_id: number, password: string) =>
    apiClient
      .post<PortalLoginResult>("/clients/login/complete", { ticket, tenant_id, password }, quiet)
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
    apiClient
      .post<{ message: string; email: string }>("/clients/me/email/code", { email }, quiet)
      .then((r) => r.data),

  /** Save the new address once its code is entered. Returns the updated profile. */
  confirm: (code: string) =>
    apiClient.post<PortalClient>("/clients/me/email/confirm", { code }, quiet).then((r) => r.data),
};
