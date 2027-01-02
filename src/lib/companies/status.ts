// src/lib/companies/status.ts
// A company's standing. Only an approved company can be booked for.
import { Archive, CheckCircle, Clock, Prohibit, XCircle } from "@phosphor-icons/react/ssr";
import type { CompanyListItem, CompanyStatus } from "@/lib/api/companies";
import type { StatusInfo, StatusMap } from "@/lib/status";

export const COMPANY_STATUS: StatusMap<CompanyStatus> = {
  pending: { label: "Pending", tone: "warning", icon: Clock },
  approved: { label: "Approved", tone: "success", icon: CheckCircle },
  rejected: { label: "Rejected", tone: "danger", icon: XCircle },
  suspended: { label: "Suspended", tone: "danger", icon: Prohibit },
};

type Shown = Pick<CompanyListItem, "status" | "status_reason" | "missing_count" | "is_archived">;

export function companyStatusInfo(c: Shown): StatusInfo {
  if (c.is_archived) return { label: "Archived", tone: "neutral", icon: Archive };
  const info = COMPANY_STATUS[c.status];
  if (c.status === "pending") {
    return c.missing_count > 0
      ? {
          ...info,
          label: `Pending · ${c.missing_count} missing`,
          hint: "Open the company to see what is still needed.",
        }
      : { ...info, tone: "info", label: "Ready to approve", hint: "Everything is in. An agency admin can approve it." };
  }
  return { ...info, hint: c.status_reason ?? undefined };
}
