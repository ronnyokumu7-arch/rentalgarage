// src/components/team-member/TeamMemberView.tsx
// A team member's profile as an admin (or the platform team) sees it.
"use client";

import { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Briefcase, UserCircle } from "@phosphor-icons/react";
import ProtectionCard from "@/components/my-profile/ProtectionCard";
import RememberedDevicesCard from "@/components/my-profile/RememberedDevicesCard";
import SignInActivityCard, { type SignInActivityCopy } from "@/components/my-profile/SignInActivityCard";
import OperationsTab from "@/components/profile/OperationsTab";
import ConfirmAccountActionModals from "@/components/team-member/ConfirmAccountActionModals";
import PermissionsCard from "@/components/team-member/PermissionsCard";
import SuspendedBanner from "@/components/team-member/SuspendedBanner";
import TeamMemberActionsBar from "@/components/team-member/TeamMemberActionsBar";
import TeamMemberDetailsCard from "@/components/team-member/TeamMemberDetailsCard";
import TeamMemberEditModal from "@/components/team-member/TeamMemberEditModal";
import TeamMemberHero from "@/components/team-member/TeamMemberHero";
import { useAuth } from "@/context/auth-context";
import { useSetPageHeader } from "@/context/page-header-context";
import { useAccountProtection } from "@/hooks/my-profile/useAccountProtection";
import { useSignInHistory } from "@/hooks/my-profile/useSignInHistory";
import { usePermissionCatalog } from "@/hooks/team-member/usePermissionCatalog";
import { useTeamMember } from "@/hooks/team-member/useTeamMember";
import { useTeamMemberActions } from "@/hooks/team-member/useTeamMemberActions";
import { teamMemberDevices } from "@/lib/api/devices";
import { teamMembersApi } from "@/lib/api/teamMembers";
import type { User } from "@/lib/types";

interface Props {
  /** "agency": an owner or admin in Team. "platform": the Rental Garage team. */
  viewer: "agency" | "platform";
}

const BACK = {
  agency: { href: "/dashboard/users", label: "Team" },
  platform: { href: "/super-admin/users", label: "All users" },
} as const;

const NO_HISTORY = () => Promise.resolve([]);

export default function TeamMemberView({ viewer }: Props) {
  useSetPageHeader("Team member", "Their details, job, access and sign-ins.");
  const params = useParams();
  const rawId = params?.id;
  const userId = rawId ? Number(Array.isArray(rawId) ? rawId[0] : rawId) : null;

  const { user: me, tenant } = useAuth();
  const { user, setUser, loading, refetch } = useTeamMember(userId);
  const catalog = usePermissionCatalog();
  const [editing, setEditing] = useState(false);

  const isSelf = Boolean(me && user && me.id === user.id);
  const viewerIsSuper = me?.role === "super_admin";
  const isOwnerTarget = Boolean(user?.is_tenant_owner);
  // The backend has the final say; this only decides which buttons to show.
  const canManage = Boolean(user) && !isSelf && (viewerIsSuper || (!isOwnerTarget && user?.role !== "super_admin"));
  const canChangeRole = canManage && !isOwnerTarget && user?.role !== "super_admin";

  const loadHistory = useCallback(() => (userId ? teamMembersApi.signIns(userId) : Promise.resolve([])), [userId]);
  const history = useSignInHistory(canManage ? loadHistory : NO_HISTORY);
  const devices = useMemo(() => teamMemberDevices(userId ?? 0), [userId]);
  const protection = useAccountProtection({
    emailVerified: Boolean(user?.email_verified),
    passwordChangedAt: user?.password_changed_at,
    failedThisWeek: history.failedThisWeek,
    historyLoaded: !history.loading,
    perspective: "admin",
  });

  const actions = useTeamMemberActions(
    user ?? PLACEHOLDER,
    (u) => setUser(u),
    () => void refetch()
  );
  const back = BACK[viewer];

  if (loading) {
    return <p className="py-20 text-center text-sm text-ink-subtle">Loading profile...</p>;
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-md py-20 text-center">
        <UserCircle size={48} aria-hidden="true" className="mx-auto text-ink-faint" />
        <h2 className="mt-3 text-lg font-bold text-ink-primary">We couldn&apos;t find this person</h2>
        <p className="mt-1 text-sm text-ink-muted">They may have been removed, or they belong to another agency.</p>
        <Link href={back.href} className="mt-4 inline-block text-sm font-semibold text-primary hover:underline">
          Back to {back.label}
        </Link>
      </div>
    );
  }

  const firstName = user.full_name.split(" ")[0];
  const agencyName = viewer === "agency" ? tenant?.name : undefined;
  const signOutHint = (
    <p className="text-xs text-ink-muted">
      Something you don&apos;t recognise? Use{" "}
      <span className="font-semibold text-ink-secondary">Sign out everywhere</span> in the ⋮ menu above.
    </p>
  );
  const activityCopy: SignInActivityCopy = {
    description: `Every sign-in and failed attempt on ${firstName}'s account in the last 90 days.`,
    empty: `Nothing yet. From now on, every sign-in on ${firstName}'s account shows up here.`,
    footer: canManage ? signOutHint : null,
  };

  return (
    <div className="space-y-6 pb-10">
      <Link
        href={back.href}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-muted transition-colors hover:text-primary"
      >
        <ArrowLeft size={16} weight="bold" aria-hidden="true" /> {back.label}
      </Link>

      {user.is_suspended && (
        <SuspendedBanner
          user={user}
          busy={actions.busy}
          onReactivate={canManage ? () => void actions.reactivate() : undefined}
        />
      )}

      <TeamMemberHero
        user={user}
        agencyName={agencyName}
        protection={canManage ? protection : undefined}
        actions={<TeamMemberActionsBar user={user} actions={actions} canManage={canManage} />}
      />

      {isSelf && (
        <p className="rounded-ui border border-surface-border bg-surface-sunken px-4 py-3 text-sm text-ink-secondary">
          This is you. Change your details, password and devices on{" "}
          <Link
            href={viewer === "platform" ? "/super-admin/profile" : "/dashboard/profile"}
            className="font-semibold text-primary hover:underline"
          >
            My Profile
          </Link>
          .
        </p>
      )}
      {!isSelf && !canManage && (
        <p className="rounded-ui border border-surface-border bg-surface-sunken px-4 py-3 text-sm text-ink-secondary">
          {isOwnerTarget
            ? "This is the agency owner. Only they can change their own account."
            : "You can see this profile, but not change it."}
        </p>
      )}

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-3">
        <div className="min-w-0 space-y-6">
          <TeamMemberDetailsCard
            user={user}
            agencyName={agencyName}
            onEdit={canManage ? () => setEditing(true) : undefined}
          />
          {canManage && (
            <ProtectionCard protection={protection} description="What keeps their account safe, at a glance." />
          )}
          <PermissionsCard user={user} catalog={catalog} showSettingsLink={viewer === "agency" && canManage} />
        </div>
        <div className="min-w-0 space-y-6 xl:col-span-2">
          {canManage && (
            <div id="activity" className="scroll-mt-24">
              <SignInActivityCard history={history} copy={activityCopy} />
            </div>
          )}
          {canManage && (
            <RememberedDevicesCard
              source={devices}
              checkboxLabel="Remember me on this device"
              description={`Devices where ${firstName} ticked "Remember me". They skip the emailed code there for 7 days.`}
              empty={`${firstName} has no remembered devices. Every new sign-in asks for a code.`}
              note="Removing a device signs them out there, and their next sign-in on it needs a fresh code."
            />
          )}
        </div>
      </div>

      <section aria-labelledby="work-heading" className="space-y-3">
        <div className="flex items-center gap-2">
          <Briefcase size={20} weight="bold" aria-hidden="true" className="text-primary" />
          <h2 id="work-heading" className="text-lg font-bold text-ink-primary">
            Work
          </h2>
          <span className="text-sm text-ink-muted">· Tasks assigned to {firstName}</span>
        </div>
        <OperationsTab userId={user.id} currentUserRole={user.role} isSelfView={false} hideHeader />
      </section>

      {editing && canManage && (
        <TeamMemberEditModal
          user={user}
          catalog={catalog}
          canChangeRole={canChangeRole}
          onClose={() => setEditing(false)}
          onSaved={setUser}
        />
      )}
      {canManage && <ConfirmAccountActionModals user={user} actions={actions} />}
    </div>
  );
}

// Hooks can't be skipped while loading, so the actions hook gets a harmless stand-in.
const PLACEHOLDER: User = {
  id: 0,
  email: "",
  full_name: "",
  role: "tenant_staff",
  is_active: false,
  is_suspended: false,
  created_at: "",
  updated_at: "",
};
