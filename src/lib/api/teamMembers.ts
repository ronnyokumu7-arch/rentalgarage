// src/lib/api/teamMembers.ts
// An admin managing one team member: details, sign-ins, signing them out.
// Quiet calls (no automatic toasts): the screens show their own messages.
import apiClient from "@/lib/api-client";
import type { UserUpdatePayload } from "@/lib/api/users";
import type { SignInEvent, User } from "@/lib/types";

const quiet = { skipToast: true } as const;

export interface SignedOutEverywhere {
  message: string;
  sessions_ended: number;
  devices_forgotten: number;
}

export const teamMembersApi = {
  update: (userId: number, data: UserUpdatePayload) =>
    apiClient.patch<User>(`/users/${userId}`, data, quiet).then((r) => r.data),

  signIns: (userId: number) =>
    apiClient.get<SignInEvent[]>(`/auth/sign-ins/users/${userId}`, quiet).then((r) => r.data),

  signOutEverywhere: (userId: number) =>
    apiClient.post<SignedOutEverywhere>(`/auth/sessions/users/${userId}/end-all`, null, quiet).then((r) => r.data),

  suspend: (userId: number, reason?: string) =>
    apiClient
      .post<User>(`/users/${userId}/suspend`, null, { ...quiet, params: { reason: reason || undefined } })
      .then((r) => r.data),

  reactivate: (userId: number) => apiClient.post<User>(`/users/${userId}/reactivate`, null, quiet).then((r) => r.data),

  sendResetLink: (userId: number) =>
    apiClient
      .post<{ message: string }>(
        `/users/${userId}/send-reset-link`,
        { send_to_email: true, send_to_phone: false },
        quiet
      )
      .then((r) => r.data),

  /** If email can't be sent, the server returns a link to share by hand instead. */
  sendVerification: (userId: number) =>
    apiClient
      .post<{ message: string; verification_link?: string }>(
        `/users/${userId}/send-verification`,
        { channel: "email" },
        quiet
      )
      .then((r) => r.data),
};
