// src/components/agency-partners/list/partnerColumns.tsx
// Desktop table columns for the partners list.
import type { ColumnDef } from "@tanstack/react-table";
import type { ColumnMeta } from "@/components/ui/DataTable";
import PartnerAvatar from "@/components/agency-partners/shared/PartnerAvatar";
import StatusBadge from "@/components/ui/StatusBadge";
import { statusOf, PARTNER_ACCOUNT_STATUS } from "@/lib/status";
import { formatDay, partnerPath } from "@/lib/agency-partners/format";
import TableLink from "@/components/ui/TableLink";
import { COL } from "@/components/ui/tableColumns";
import { displayPhone } from "@/lib/phone";
import { Phone } from "@phosphor-icons/react/ssr";
import type { PartnerListItem } from "@/lib/agency-partners/types";
import PersonName from "@/components/ui/PersonName";

function agreementText(p: PartnerListItem): string {
  if (p.agreement_status === "active") return `Since ${formatDay(p.agreement_starts_on)}`;
  if (p.agreement_status === "ended") return "Ended";
  return "Not signed";
}

export const partnerColumns: ColumnDef<PartnerListItem, unknown>[] = [
  {
    header: "Partner",
    accessorKey: "full_name",
    // Stretches: the email under the name is the longest text in the table.
    meta: COL.identityFlex,
    cell: ({ row }) => (
      <div className="flex items-center gap-3 min-w-0">
        <PartnerAvatar
          name={row.original.full_name}
          size="sm"
          status={statusOf(PARTNER_ACCOUNT_STATUS, row.original.account_status)}
        />
        <div className="min-w-0 flex flex-col">
          <TableLink href={partnerPath(row.original.id)}>
            <PersonName name={row.original.full_name} />
          </TableLink>
          <p className="text-xs text-ink-muted truncate">{row.original.email}</p>
        </div>
      </div>
    ),
  },
  {
    header: "Account",
    accessorKey: "account_status",
    meta: COL.status,
    cell: ({ row }) => <StatusBadge {...statusOf(PARTNER_ACCOUNT_STATUS, row.original.account_status)} />,
  },
  {
    header: "Agreement",
    id: "agreement",
    meta: { width: 180 } as ColumnMeta,
    cell: ({ row }) => (
      <span className={`text-sm ${row.original.agreement_status === "active" ? "text-ink-primary" : "text-ink-muted"}`}>
        {agreementText(row.original)}
      </span>
    ),
  },
  {
    header: "Cars",
    accessorKey: "vehicle_count",
    meta: COL.count,
    cell: ({ row }) => <span className="text-sm font-semibold text-ink-primary">{row.original.vehicle_count}</span>,
  },
  {
    header: "Phone",
    accessorKey: "phone_number",
    meta: COL.phone,
    cell: ({ row }) =>
      row.original.phone_number ? (
        <TableLink
          variant="contact"
          href={`tel:${row.original.phone_number.replace(/\s/g, "")}`}
          leading={<Phone size={12} className="flex-shrink-0 text-ink-subtle" aria-hidden="true" />}
        >
          {displayPhone(row.original.phone_number)}
        </TableLink>
      ) : (
        <span className="text-sm text-ink-subtle">—</span>
      ),
  },
];
