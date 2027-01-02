// src/components/companies/CompanyInfoCards.tsx
// A company's details and contacts. Each pen opens its edit window.
import { AddressBook, Buildings, EnvelopeSimple, Phone } from "@phosphor-icons/react";
import EditDetailsButton from "@/components/my-profile/EditDetailsButton";
import ProfileFact from "@/components/my-profile/ProfileFact";
import PortalCard from "@/components/partner/shared/PortalCard";
import type { Company, CompanyContact } from "@/lib/api/companies";
import { displayPhone } from "@/lib/client-profile/format";
import { CONTACT_ROLES } from "@/lib/companies/form";

interface CardProps {
  company: Company;
  onEdit?: () => void;
}

export function CompanyDetailsCard({ company: c, onEdit }: CardProps) {
  return (
    <div id="details" className="scroll-mt-24">
      <PortalCard
        icon={Buildings}
        title="Details"
        description="Registration, tax and how to reach them."
        action={onEdit ? <EditDetailsButton label="Edit details" onClick={onEdit} /> : undefined}
      >
        <dl className="divide-y divide-surface-border">
          <ProfileFact label="Type" value={c.type_label} />
          {c.trading_name && <ProfileFact label="Trading name" value={c.trading_name} />}
          <ProfileFact label="Registration number" value={c.registration_number} />
          <ProfileFact label="KRA PIN" value={c.tax_id} />
          <ProfileFact label="Phone" value={displayPhone(c.phone)} />
          <ProfileFact label="Email" value={c.email} />
          <ProfileFact label="Address" value={c.address} />
          {c.website && <ProfileFact label="Website" value={c.website} />}
        </dl>
        {c.notes && (
          <p className="mt-4 whitespace-pre-line break-words rounded-ui bg-surface-sunken p-3 text-sm text-ink-secondary">
            {c.notes}
          </p>
        )}
      </PortalCard>
    </div>
  );
}

const iconLink =
  "flex h-9 w-9 shrink-0 items-center justify-center rounded-ui border border-surface-border text-ink-muted transition-colors hover:bg-surface-hover hover:text-primary";

function Contact({ title, contact }: { title: string; contact: CompanyContact | null }) {
  return (
    <li className="flex items-center gap-2 py-3 first:pt-0 last:pb-0">
      <div className="min-w-0 flex-1">
        <p className="text-xs text-ink-muted">{[title, contact?.job_title].filter(Boolean).join(" · ")}</p>
        <p className={`truncate text-sm ${contact ? "font-semibold text-ink-primary" : "text-ink-muted"}`}>
          {contact?.full_name ?? "Not added"}
        </p>
        {contact && (
          <p className="truncate text-sm text-ink-muted" title={contact.email ?? undefined}>
            {contact.email ?? displayPhone(contact.phone) ?? "No phone or email yet"}
          </p>
        )}
      </div>
      {contact?.phone && (
        <a href={`tel:${contact.phone}`} aria-label={`Call ${contact.full_name}`} title="Call" className={iconLink}>
          <Phone size={18} weight="bold" aria-hidden="true" />
        </a>
      )}
      {contact?.email && (
        <a
          href={`mailto:${contact.email}`}
          aria-label={`Email ${contact.full_name}`}
          title="Email"
          className={iconLink}
        >
          <EnvelopeSimple size={18} weight="bold" aria-hidden="true" />
        </a>
      )}
    </li>
  );
}

export function CompanyContactsCard({ company, onEdit }: CardProps) {
  return (
    <div id="contacts" className="scroll-mt-24">
      <PortalCard
        icon={AddressBook}
        title="Contacts"
        description="Who approves trips, pays and signs."
        action={onEdit ? <EditDetailsButton label="Edit contacts" onClick={onEdit} /> : undefined}
      >
        <ul className="divide-y divide-surface-border">
          {CONTACT_ROLES.map(({ role, title }) => (
            <Contact key={role} title={title} contact={company[role]} />
          ))}
        </ul>
      </PortalCard>
    </div>
  );
}
