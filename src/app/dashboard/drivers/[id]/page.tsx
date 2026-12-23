// src/app/dashboard/drivers/[id]/page.tsx
// A driver's page in the agency dashboard.
"use client";

import { useParams } from "next/navigation";
import DriverProfileView from "@/components/driver-profile/DriverProfileView";

export default function DriverProfilePage() {
  const params = useParams();
  return <DriverProfileView driverId={Number(params.id)} />;
}
