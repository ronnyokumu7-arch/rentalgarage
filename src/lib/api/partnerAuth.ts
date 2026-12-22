// src/lib/api/partnerAuth.ts
// Partner portal authentication endpoints (/api/v1/partner/auth/*).
// Auth screens show their own inline messages, so toasts are skipped here.
import partnerApi from "@/lib/partner/api-client";
import { getPartnerDeviceToken, getPartnerRefreshToken } from "@/lib/partner/session";
import type {
  Partner,
  PartnerChangePasswordInput,
  PartnerCodeChallenge,
  PartnerContactInput,
  PartnerEmailChangeInput,
  PartnerLoginInput,
  PartnerResetPasswordInput,
  PartnerSetupInput,
  PartnerTokens,
  PartnerVerifyCodeInput,
} from "@/lib/partner/types";
import type { DeviceLimit, SignInEvent } from "@/lib/types";

const quiet = { skipToast: true } as const;

export interface PartnerNotice {
  type: "success" | "info" | "warning" | "error";
  title: string;
  message: string;
}

export const partnerAuthApi = {
  /** Signs in straight away on a remembered device; otherwise emails a code. */
  login: (input: PartnerLoginInput) =>
    partnerApi
      .post<PartnerTokens | PartnerCodeChallenge>("/partner/auth/login", input, quiet)
      .then((r) => r.data),

  /** Second step: the code from the email. */
  verifyCode: (input: PartnerVerifyCodeInput) =>
    partnerApi
      .post<PartnerTokens | DeviceLimit>("/partner/auth/verify-code", input, quiet)
      .then((r) => r.data),

  /** Accept an invite: choose a password and sign in. */
  acceptInvite: (input: PartnerSetupInput) =>
    partnerApi.post<PartnerTokens>("/partner/auth/setup", input, quiet).then((r) => r.data),

  logout: () => {
    const refresh_token = getPartnerRefreshToken();
    return partnerApi.post("/partner/auth/logout", refresh_token ? { refresh_token } : {}, quiet);
  },

  forgotPassword: (email: string) =>
    partnerApi
      .post<PartnerNotice>("/partner/auth/forgot-password", { email }, quiet)
      .then((r) => r.data),

  resetPassword: (input: PartnerResetPasswordInput) =>
    partnerApi
      .post<PartnerNotice>("/partner/auth/reset-password", input, quiet)
      .then((r) => r.data),

  /** Signs out every other device; returns fresh tokens for this one. */
  // Sends this browser's device secret so a remembered device stays remembered.
  changePassword: (input: PartnerChangePasswordInput) => {
    const device = getPartnerDeviceToken();
    return partnerApi
      .post<PartnerTokens>(
        "/partner/auth/change-password",
        input,
        device ? { ...quiet, headers: { "X-Device-Token": device } } : quiet,
      )
      .then((r) => r.data);
  },

  signIns: () => partnerApi.get<SignInEvent[]>("/partner/sign-ins", quiet).then((r) => r.data),

  me: () => partnerApi.get<Partner>("/partner/me", quiet).then((r) => r.data),

  /** The partner's own phone. Payout details can only be changed by the agency. */
  updateContact: (input: PartnerContactInput) =>
    partnerApi.patch<Partner>("/partner/me", input, quiet).then((r) => r.data),

  /** Sends a confirmation link to the new address; nothing changes until it's opened. */
  requestEmailChange: (input: PartnerEmailChangeInput) =>
    partnerApi.post<PartnerNotice>("/partner/auth/change-email", input, quiet).then((r) => r.data),

  /** From the link in the new inbox. Works without being signed in. */
  confirmEmail: (token: string) =>
    partnerApi.post<Partner>("/partner/auth/confirm-email", { token }, quiet).then((r) => r.data),
};
