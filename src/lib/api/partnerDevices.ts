// src/lib/api/partnerDevices.ts
// A partner's own remembered devices (/api/v1/partner/devices).
import partnerApi from "@/lib/partner/api-client";
import { getPartnerDeviceToken } from "@/lib/partner/session";
import type { DeviceSource } from "@/hooks/auth/useRememberedDevices";
import type { RememberedDevice } from "@/lib/types";

export const partnerDevices: DeviceSource = {
  list: () => {
    const token = getPartnerDeviceToken();
    return partnerApi
      .get<RememberedDevice[]>("/partner/devices", token ? { headers: { "X-Device-Token": token } } : undefined)
      .then((r) => r.data);
  },
  forget: (deviceId) => partnerApi.delete(`/partner/devices/${deviceId}`),
};
