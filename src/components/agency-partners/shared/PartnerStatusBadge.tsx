// src/components/agency-partners/shared/PartnerStatusBadge.tsx
import Badge from "@/components/ui/Badge";
import { ACCOUNT_STATUS } from "@/lib/agency-partners/format";
import type { PartnerAccountStatus } from "@/lib/agency-partners/types";

export default function PartnerStatusBadge({ status }: { status: PartnerAccountStatus }) {
  const { label, variant, hint } = ACCOUNT_STATUS[status];
  return (
    <span title={hint}>
      <Badge variant={variant} dot>
        {label}
      </Badge>
    </span>
  );
}
