// src/lib/api/devices.ts
// Remembered devices (/api/v1/auth/devices). Removing a device signs it out.
import apiClient from "@/lib/api-client";
import { getRememberedDevice } from "@/context/auth-context";
import type { RememberedDevice } from "@/lib/types";

export const devicesApi = {
  /** Your remembered devices; this browser is marked as current. */
  mine: () => {
    const token = getRememberedDevice();
    return apiClient
      .get<RememberedDevice[]>("/auth/devices", token ? { headers: { "X-Device-Token": token } } : undefined)
      .then((r) => r.data);
  },

  forget: (deviceId: number) => apiClient.delete(`/auth/devices/${deviceId}`),

  /** A team member's devices (agency admins; the owner's are protected). */
  forMember: (userId: number) =>
    apiClient.get<RememberedDevice[]>(`/auth/devices/users/${userId}`, { skipToast: true }).then((r) => r.data),

  forgetForMember: (userId: number, deviceId: number) =>
    apiClient.delete(`/auth/devices/users/${userId}/${deviceId}`),
};
