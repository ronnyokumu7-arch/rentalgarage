// src/app/dashboard/fleet/new/page.tsx
// Add a car. Computers get the full page; phones get the step-by-step sheet
// (normally opened from the fleet list, but this address works on phones too).
"use client";

import { useRouter } from "next/navigation";
import NewVehicleDesktop from "@/components/fleet/new-vehicle/NewVehicleDesktop";
import NewVehicleSheet from "@/components/fleet/new-vehicle/NewVehicleSheet";
import { useNewVehicleForm } from "@/hooks/fleet/useNewVehicleForm";
import { useSetPageHeader } from "@/context/page-header-context";
import { useIsPhone } from "@/hooks/useIsPhone";

function DesktopAddCar() {
  const form = useNewVehicleForm();
  return <NewVehicleDesktop form={form} />;
}

export default function NewVehiclePage() {
  const router = useRouter();
  const isPhone = useIsPhone();
  useSetPageHeader("Add a car", "It joins your fleet as pending until you activate it.");

  if (isPhone === null) return null;
  if (isPhone) return <NewVehicleSheet open onClose={() => router.push("/dashboard/fleet")} />;
  return <DesktopAddCar />;
}
