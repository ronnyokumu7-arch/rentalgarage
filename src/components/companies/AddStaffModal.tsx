// src/components/companies/AddStaffModal.tsx
// Add a staff driver: pick someone who is already a client, or invite someone new with their own link.
// Mounted only while open.
"use client";

import { useEffect, useMemo, useState } from "react";
import { User, UserPlus } from "@phosphor-icons/react";
import ClientInviteFields, { EMPTY_INVITE, inviteReady } from "@/components/client/invite/ClientInviteFields";
import FormModal from "@/components/forms/FormModal";
import SearchSelectField from "@/components/forms/SearchSelectField";
import TextField from "@/components/forms/TextField";
import Modal from "@/components/ui/Modal";
import PremiumTabSwitcher from "@/components/ui/PremiumTabSwitcher";
import ShareLinkButtons from "@/components/ui/ShareLinkButtons";
import { useFormSubmission } from "@/hooks/useFormSubmission";
import { clientsApi } from "@/lib/api/clients";
import type { ClientInvite } from "@/lib/api/clientInvites";
import { companiesApi, type Company } from "@/lib/api/companies";
import { normalizePersonName } from "@/lib/client-name";
import { inviteShare } from "@/lib/clients/invite-share";
import { formatDay } from "@/lib/format-date";
import toast from "@/lib/notifications";
import { displayPhone } from "@/lib/phone";
import type { Client } from "@/lib/types";

const TABS = [
  { id: "existing", label: "Already a client", icon: User },
  { id: "new", label: "Someone new", icon: UserPlus },
];

interface Props {
  company: Company;
  /** Clients who drive for this company now: left out of the list. */
  linkedIds: number[];
  onClose: () => void;
  onChanged: () => void;
}

export default function AddStaffModal({ company, linkedIds, onClose, onChanged }: Props) {
  const [tab, setTab] = useState("existing");
  const [clients, setClients] = useState<Client[] | null>(null);
  const [clientId, setClientId] = useState("");
  const [person, setPerson] = useState(EMPTY_INVITE);
  const [workEmail, setWorkEmail] = useState("");
  const [invite, setInvite] = useState<ClientInvite | null>(null);
  const { submitting, error, fieldErrors, run, clearErrors } = useFormSubmission();
  const isNew = tab === "new";

  useEffect(() => {
    let gone = false;
    clientsApi
      .list({ include_invited: true })
      .then((rows) => !gone && setClients(rows))
      .catch(() => !gone && setClients([]));
    return () => {
      gone = true;
    };
  }, []);

  const choices = useMemo(
    () =>
      (clients ?? [])
        .filter((c) => !linkedIds.includes(c.id))
        .map((c) => ({
          value: String(c.id),
          label: [c.full_name, displayPhone(c.phone)].filter(Boolean).join(" · "),
        }))
        .sort((a, b) => a.label.localeCompare(b.label)),
    [clients, linkedIds]
  );

  const submit = () =>
    void run(async () => {
      const email = workEmail.trim() || null;
      if (isNew) {
        const made = await companiesApi.inviteMember(company.id, {
          ...person,
          first_name: normalizePersonName(person.first_name),
          last_name: normalizePersonName(person.last_name),
          work_email: email,
        });
        setInvite(made);
      } else {
        await companiesApi.linkMember(company.id, Number(clientId), email);
        toast.success("Staff driver added");
        onClose();
      }
      onChanged();
    });

  if (invite) {
    return (
      <Modal
        open
        onClose={onClose}
        title="Share invite link"
        subtitle={`For ${invite.expected_name}, who will drive for ${company.name}`}
        size="sm"
      >
        <div className="space-y-3">
          <ShareLinkButtons {...inviteShare(invite)} sms={invite.expected_phone || true} preview />
          <p className="text-center text-xs text-ink-subtle">Works once · expires {formatDay(invite.expires_at)}</p>
        </div>
      </Modal>
    );
  }

  return (
    <FormModal
      open
      onClose={onClose}
      title="Add a staff driver"
      subtitle={`They will drive for ${company.name}.`}
      submitLabel={isNew ? "Make invite link" : "Add driver"}
      submitting={submitting}
      submitDisabled={isNew ? !inviteReady(person) : !clientId}
      error={error}
      onSubmit={submit}
    >
      <PremiumTabSwitcher
        tabs={TABS}
        activeTab={tab}
        onTabChange={(next: string) => {
          setTab(next);
          clearErrors();
        }}
      />
      {isNew ? (
        <ClientInviteFields value={person} onChange={setPerson} />
      ) : (
        <SearchSelectField
          label="Client"
          required
          options={choices}
          value={clientId}
          onChange={setClientId}
          disabled={!clients}
          placeholder={clients ? "Search by name or phone" : "Loading clients..."}
          noMatchText="No client matches. Use Someone new to invite them."
        />
      )}
      <TextField
        label="Work email"
        type="email"
        placeholder="name@company.co.ke"
        maxLength={255}
        autoComplete="off"
        hint="Optional. Their personal email and sign-in don't change."
        value={workEmail}
        error={fieldErrors.work_email}
        onChange={(e) => setWorkEmail(e.target.value)}
      />
    </FormModal>
  );
}
