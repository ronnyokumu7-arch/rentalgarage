// src/app/dashboard/clients/companies/[id]/page.tsx
// A corporate client's page in the agency dashboard.
"use client";

import { useParams } from "next/navigation";
import CompanyProfileView from "@/components/companies/CompanyProfileView";

export default function CompanyProfilePage() {
  const params = useParams();
  return <CompanyProfileView companyId={Number(params.id)} />;
}
