// src/components/client-profile/ClientProfileView.tsx
// A client's page in the agency dashboard.
"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ClipboardText, UserCircle } from "@phosphor-icons/react";
import ReviewVerificationModal from "@/components/client/ReviewVerificationModal";
import DrivingEditModal from "@/components/client/[id]/DrivingEditModal";
import EmergencyContactEditModal from "@/components/client/[id]/EmergencyContactEditModal";
import IdentityEditModal from "@/components/client/[id]/IdentityEditModal";
import ChecklistCard from "@/components/my-profile/ChecklistCard";
import ClientActionsBar, { ClientActionsMenu } from "@/components/client-profile/ClientActionsBar";
import ClientConfirmModals from "@/components/client-profile/ClientConfirmModals";
import ClientDocumentsCard from "@/components/client-profile/ClientDocumentsCard";
import { ClientDetailsCard, ClientDrivingCard, ClientEmergencyCard } from "@/components/client-profile/ClientInfoCards";
import ClientKeyNumbers from "@/components/client-profile/ClientKeyNumbers";
import ClientNotices from "@/components/client-profile/ClientNotices";
import ClientProfileHero from "@/components/client-profile/ClientProfileHero";
import ClientTripsCard from "@/components/client-profile/ClientTripsCard";
import DrivesFor from "@/components/companies/DrivesFor";
import { useSetPageHeader } from "@/context/page-header-context";
import { useClientActions } from "@/hooks/client-profile/useClientActions";
import { useClientOverview } from "@/hooks/client-profile/useClientOverview";
import { useClientProfile } from "@/hooks/clients/useClientProfile";
import { clientReadiness } from "@/lib/client-profile/readiness";
import InvitedClientProfile from "@/components/client-profile/InvitedClientProfile";

export default function ClientProfileView({ clientId }: { clientId: number }) {
  useSetPageHeader("Client", "Their details, documents, money and rentals.");
  const profile = useClientProfile(clientId);
  const overview = useClientOverview(clientId);
  const refresh = () => {
    // Quiet re-read after an action: the page stays as it is.
    void profile.loadClient(true);
    overview.reload();
  };
  const actions = useClientActions(profile.clientData, refresh);
  const [reviewing, setReviewing] = useState(false);

  if (profile.isFetching && !profile.clientData)
    return <p className="py-20 text-center text-sm text-ink-subtle">Loading client...</p>;

  const c = profile.clientData;
  if (!c) {
    return (
      <div className="mx-auto max-w-md py-20 text-center">
        <UserCircle size={48} aria-hidden="true" className="mx-auto text-ink-faint" />
        <h2 className="mt-3 text-lg font-bold text-ink-primary">We couldn&apos;t find this client</h2>
        <p className="mt-1 text-sm text-ink-muted">They may have been archived, or they belong to another agency.</p>
        <Link
          href="/dashboard/clients"
          className="mt-4 inline-block text-sm font-semibold text-primary hover:underline"
        >
          Back to Clients
        </Link>
      </div>
    );
  }

  // Invited (link sent, not filled in): only their link to offer.
  if (c.is_invited) {
    return (
      <div className="space-y-6 pb-10">
        <Link
          href="/dashboard/clients"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-muted transition-colors hover:text-primary"
        >
          <ArrowLeft size={16} weight="bold" aria-hidden="true" /> Clients
        </Link>
        <InvitedClientProfile client={c} onChanged={refresh} />
        <DrivesFor clientId={clientId} />
      </div>
    );
  }

  const name = [c.first_name, c.last_name].filter(Boolean).join(" ") || c.full_name;
  const readiness = clientReadiness(c);
  const editable = !c.is_archived;

  return (
    <div className="space-y-6 pb-10">
      <Link
        href="/dashboard/clients"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-muted transition-colors hover:text-primary"
      >
        <ArrowLeft size={16} weight="bold" aria-hidden="true" /> Clients
      </Link>

      <ClientProfileHero
        client={c}
        readiness={readiness}
        actions={<ClientActionsBar client={c} actions={actions} onReview={() => setReviewing(true)} />}
        phoneMenu={<ClientActionsMenu client={c} actions={actions} onReview={() => setReviewing(true)} />}
      />

      <ClientNotices client={c} onReview={() => setReviewing(true)} onReactivate={() => void actions.reactivate()} />

      <DrivesFor clientId={clientId} />

      <ClientKeyNumbers summary={overview.summary} failed={overview.summaryFailed} />

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-3">
        <div className="min-w-0 space-y-6">
          <ClientDetailsCard client={c} onEdit={editable ? () => profile.setEditModal("identity") : undefined} />
          <ClientDrivingCard client={c} onEdit={editable ? () => profile.setEditModal("driving") : undefined} />
          <ClientEmergencyCard client={c} onEdit={editable ? () => profile.setEditModal("emergency") : undefined} />
        </div>
        <div className="min-w-0 space-y-6 xl:col-span-2">
          <ChecklistCard
            id="ready"
            icon={ClipboardText}
            title="Ready to rent"
            description="What you need from them before handing over a car."
            items={readiness.items}
          />
          <ClientDocumentsCard client={c} onChanged={refresh} />
          <ClientTripsCard bookings={overview.bookings} />
        </div>
      </div>

      <IdentityEditModal
        open={profile.editModal === "identity"}
        client={c}
        formData={profile.formData}
        updateField={profile.updateField}
        avatarFile={profile.avatarFile}
        setAvatarFile={profile.setAvatarFile}
        avatarPreview={profile.avatarPreview}
        setAvatarPreview={profile.setAvatarPreview}
        loading={profile.loading}
        onClose={profile.closeModal}
        onSave={profile.handleSaveModal}
      />
      <DrivingEditModal
        open={profile.editModal === "driving"}
        client={c}
        formData={profile.formData}
        updateField={profile.updateField}
        driverIdFrontFile={profile.driverIdFrontFile}
        setDriverIdFrontFile={profile.setDriverIdFrontFile}
        driverDlFrontFile={profile.driverDlFrontFile}
        setDriverDlFrontFile={profile.setDriverDlFrontFile}
        loading={profile.loading}
        onClose={profile.closeModal}
        onSave={profile.handleSaveModal}
      />
      <EmergencyContactEditModal
        open={profile.editModal === "emergency"}
        formData={profile.formData}
        updateField={profile.updateField}
        loading={profile.loading}
        onClose={profile.closeModal}
        onSave={profile.handleSaveModal}
      />
      <ReviewVerificationModal
        isOpen={reviewing}
        onClose={() => setReviewing(false)}
        personId={clientId}
        personType="client"
        onSuccess={refresh}
      />
      <ClientConfirmModals name={name} actions={actions} />
    </div>
  );
}
