// src/components/client-portal/profile/OwnProfileView.tsx
// The client's own profile in the portal: who they are, their trips, what they can update,
// and their sign-in details. Shows only portal-safe fields.
"use client";

import { CalendarBlank, CarProfile, ListChecks, Prohibit, Timer } from "@phosphor-icons/react";
import EmailCard from "@/components/client-portal/profile/EmailCard";
import OwnContactEditModal from "@/components/client-portal/profile/OwnContactEditModal";
import { OwnContactCard, OwnDetailsCard } from "@/components/client-portal/profile/OwnInfoCards";
import OwnProfileHero from "@/components/client-portal/profile/OwnProfileHero";
import OwnTripsCard from "@/components/client-portal/profile/OwnTripsCard";
import ChecklistCard from "@/components/my-profile/ChecklistCard";
import PasswordCard from "@/components/my-profile/PasswordCard";
import StatTile from "@/components/my-profile/StatTile";
import { useClientAuth } from "@/context/ClientAuthProvider";
import { useAgencyBrand } from "@/hooks/client-portal/useAgencyBrand";
import { useClientPasswordChange } from "@/hooks/client-portal/useClientPasswordChange";
import { useOwnContactForm } from "@/hooks/client-portal/useOwnContactForm";
import { useOwnTrips } from "@/hooks/client-portal/useOwnTrips";
import type { PortalClient } from "@/lib/api/clients";
import { ownReadiness, ownTrips } from "@/lib/client-portal/ownProfile";
import { shortDate } from "@/lib/client-profile/format";

export default function OwnProfileView() {
  const { client } = useClientAuth();
  if (!client) return null;
  return <OwnProfile client={client} />;
}

function OwnProfile({ client }: { client: PortalClient }) {
  const { brand } = useAgencyBrand(client.tenant_id);
  const agency = brand?.name ?? "your agency";
  const { bookings } = useOwnTrips();
  const contact = useOwnContactForm(client);
  const password = useClientPasswordChange();
  const readiness = ownReadiness(client, agency);
  const trips = bookings ? ownTrips(bookings) : null;
  const next = trips?.current ?? trips?.next ?? null;

  return (
    <div className="space-y-6 pb-10">
      <OwnProfileHero client={client} agency={agency} readiness={readiness} />

      {client.status === "suspended" && (
        <div role="status" className="flex items-start gap-3 rounded-ui border border-danger-border bg-danger-bg p-4">
          <Prohibit size={22} weight="bold" aria-hidden="true" className="mt-0.5 shrink-0 text-danger-text" />
          <div>
            <p className="text-sm font-semibold text-danger-text">Your account is on hold</p>
            <p className="mt-0.5 text-sm text-danger-text">New bookings are paused. Contact {agency} to sort it out.</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
        <StatTile
          icon={CarProfile}
          label="Trips"
          value={trips ? String(trips.completed) : "…"}
          hint="Completed so far"
        />
        <StatTile
          icon={CalendarBlank}
          label="Coming up"
          value={trips ? String(trips.upcoming + (trips.current ? 1 : 0)) : "…"}
          hint={
            next
              ? `${trips?.current ? "On the road until" : "Next on"} ${shortDate(trips?.current ? next.end_date : next.start_date)}`
              : "Nothing booked yet"
          }
        />
        <StatTile
          icon={Timer}
          label="Days rented"
          value={trips ? String(trips.daysRented) : "…"}
          hint="Across finished trips"
        />
      </div>

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-3">
        <div className="min-w-0 space-y-6">
          <OwnDetailsCard client={client} agency={agency} />
          <OwnContactCard client={client} onEdit={contact.start} />
        </div>
        <div className="min-w-0 space-y-6 xl:col-span-2">
          <ChecklistCard
            id="ready"
            icon={ListChecks}
            title="Ready to rent"
            description="What helps your next booking go smoothly."
            items={readiness.items}
          />
          <OwnTripsCard trips={trips} loading={!bookings} />
          <EmailCard email={client.email} />
          <PasswordCard
            form={password}
            neverAsks={agency}
            description="The password you use to sign in to this portal."
            successText="Password changed. Any other phone or computer you were signed in on has been signed out."
          />
        </div>
      </div>

      <OwnContactEditModal form={contact} />
    </div>
  );
}
