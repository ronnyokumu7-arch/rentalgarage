// src/lib/driver-profile/labels.ts
// Plain words for a driver's job type and pay.
import type { DriverEmploymentType, DriverPayMode } from "@/lib/types";

export const EMPLOYMENT_LABEL: Record<DriverEmploymentType, string> = {
  in_house: "Company driver",
  contracted: "Contract driver",
  client: "A client's own driver",
};

export const PAY_MODE_LABEL: Record<DriverPayMode, string> = {
  commission: "Commission",
  fixed_per_job: "Fixed fee per job",
  payroll: "On payroll",
};
