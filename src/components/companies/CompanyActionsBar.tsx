// src/components/companies/CompanyActionsBar.tsx
// Call, WhatsApp and the "⋮" menu on a company's page (the menu also stands alone for phones).
"use client";

import {
  Archive,
  ArrowCounterClockwise,
  CheckCircle,
  PencilSimple,
  Prohibit,
  SealCheck,
  XCircle,
} from "@phosphor-icons/react";
import ContactButtons from "@/components/my-profile/ContactButtons";
import ProfileMenu, { type ProfileMenuItem } from "@/components/my-profile/ProfileMenu";
import type { CompanyActions } from "@/hooks/companies/useCompanyActions";
import type { Company } from "@/lib/api/companies";
import { phoneDigits } from "@/lib/client-profile/format";

interface Props {
  company: Company;
  actions: CompanyActions;
  isAdmin: boolean;
  onEdit: () => void;
}

export function CompanyMenu({ company: c, actions, isAdmin, onEdit }: Props) {
  const items: ProfileMenuItem[] = [];
  if (c.is_archived) {
    if (isAdmin) items.push({ icon: ArrowCounterClockwise, label: "Restore company", onClick: actions.restore });
  } else {
    items.push({ icon: PencilSimple, label: "Edit details", onClick: onEdit });
    if (isAdmin) {
      if (c.status === "pending" || c.status === "rejected")
        items.push({
          icon: SealCheck,
          label: "Approve company",
          onClick: actions.approve,
          disabled: !!c.missing.length,
        });
      if (c.status === "suspended")
        items.push({ icon: CheckCircle, label: "Reactivate company", onClick: actions.reactivate });
      if (c.status === "pending")
        items.push({ icon: XCircle, label: "Reject company", onClick: () => actions.ask("reject"), danger: true });
      if (c.status !== "suspended")
        items.push({ icon: Prohibit, label: "Suspend company", onClick: () => actions.ask("suspend"), danger: true });
      items.push({ icon: Archive, label: "Archive company", onClick: actions.archive, danger: true });
    }
  }
  return items.length ? <ProfileMenu label="Company actions" items={items} busy={actions.busy} /> : null;
}

export default function CompanyActionsBar(props: Props) {
  const { company } = props;
  const digits = phoneDigits(company.admin?.phone ?? company.phone);
  return (
    <div className="flex items-center gap-2">
      {digits && <ContactButtons digits={digits} name={company.admin?.full_name ?? company.name} />}
      <div className="hidden sm:block">
        <CompanyMenu {...props} />
      </div>
    </div>
  );
}
