// src/app/dashboard/clients/[id]/page.tsx
// A client's page in the agency dashboard.
"use client";

import { useParams } from "next/navigation";
import ClientProfileView from "@/components/client-profile/ClientProfileView";

export default function ClientProfilePage() {
  const params = useParams();
  return <ClientProfileView clientId={Number(params.id)} />;
}
