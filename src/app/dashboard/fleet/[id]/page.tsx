// src/app/dashboard/fleet/[id]/page.tsx
// A car's page in the agency dashboard.
"use client";

import VehicleProfileView from "@/components/vehicle-profile/VehicleProfileView";

export default function VehicleDetailPage({ params }: { params: { id: string } }) {
  return <VehicleProfileView vehicleId={Number(params.id)} />;
}
