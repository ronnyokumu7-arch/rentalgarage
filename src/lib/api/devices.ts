// src/lib/api/devices.ts
// Agency remembered devices (/api/v1/auth/devices). Removing a device signs it out.
import apiClient from "@/lib/api-client";
import { getRememberedDevice } from "@/context/auth-context";
import type { DeviceSource } from "@/hooks/auth/useRememberedDevices";
import type { RememberedDevice } from "@/lib/types";

/** Your own remembered devices; this browser is marked as current. */
export const myDevices: DeviceSource = {
  list: () => {
    const token = getRememberedDevice();
    return apiClient
      .get<RememberedDevice[]>("/auth/devices", token ? { headers: { "X-Device-Token": token } } : undefined)
      .then((r) => r.data);
  },
  forget: (deviceId) => apiClient.delete(`/auth/devices/${deviceId}`),
};

/** A team member's devices (agency admins; the owner's are protected). */
export const teamMemberDevices = (userId: number): DeviceSource => ({
  list: () =>
    apiClient.get<RememberedDevice[]>(`/auth/devices/users/${userId}`, { skipToast: true }).then((r) => r.data),
  forget: (deviceId) => apiClient.delete(`/auth/devices/users/${userId}/${deviceId}`),
});
