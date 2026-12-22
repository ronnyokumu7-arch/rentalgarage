// src/components/partner/settings/RememberedDevicesCard.tsx
"use client";

import RememberedDevicesCard from "@/components/my-profile/RememberedDevicesCard";
import { partnerDevices } from "@/lib/api/partnerDevices";

export default function PartnerRememberedDevicesCard() {
  return <RememberedDevicesCard source={partnerDevices} checkboxLabel="Remember this device" />;
}
