// src/lib/api/profile.ts
// My Profile for agency staff and platform admins. Email and password changes
// prove the current password; each returns fresh tokens for this device.
import apiClient from "@/lib/api-client";
import { getRememberedDevice } from "@/context/auth-context";
import type { LoginCodeChallenge, LoginResponse, SignInEvent, User } from "@/lib/types";

export interface MyProfileUpdate {
  full_name?: string;
  phone_number?: string | null;
  job_title?: string | null;
}

const quiet = { skipToast: true } as const;

/** Marks this browser so a remembered device stays remembered after the change. */
function thisDevice() {
  const token = getRememberedDevice();
  return { ...quiet, ...(token ? { headers: { "X-Device-Token": token } } : {}) };
}

export const profileApi = {
  update: (data: MyProfileUpdate) => apiClient.patch<User>("/users/me", data, quiet).then((r) => r.data),

  uploadPhoto: (file: File) => {
    const form = new FormData();
    form.append("file", file);
    return apiClient
      .post<User>("/users/me/avatar", form, { ...quiet, headers: { "Content-Type": "multipart/form-data" } })
      .then((r) => r.data);
  },

  signIns: () => apiClient.get<SignInEvent[]>("/auth/me/sign-ins", quiet).then((r) => r.data),

  changePassword: (current_password: string, new_password: string) =>
    apiClient
      .post<LoginResponse>("/auth/me/password", { current_password, new_password }, thisDevice())
      .then((r) => r.data),

  startEmailChange: (new_email: string, current_password: string) =>
    apiClient
      .post<LoginCodeChallenge>("/auth/me/email", { new_email, current_password }, quiet)
      .then((r) => r.data),

  confirmEmailChange: (challenge: string, code: string) =>
    apiClient
      .post<LoginResponse>("/auth/me/email/confirm", { challenge, code }, thisDevice())
      .then((r) => r.data),
};
