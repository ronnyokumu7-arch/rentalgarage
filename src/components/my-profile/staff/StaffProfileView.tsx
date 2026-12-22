// src/components/my-profile/staff/StaffProfileView.tsx
// My Profile for agency staff and platform admins.
"use client";

import PasswordCard from "@/components/my-profile/PasswordCard";
import ProtectionCard from "@/components/my-profile/ProtectionCard";
import RememberedDevicesCard from "@/components/my-profile/RememberedDevicesCard";
import SignInActivityCard from "@/components/my-profile/SignInActivityCard";
import StaffDetailsCard from "@/components/my-profile/staff/StaffDetailsCard";
import StaffProfileHero from "@/components/my-profile/staff/StaffProfileHero";
import { useAuth } from "@/context/auth-context";
import { useSetPageHeader } from "@/context/page-header-context";
import { useAccountProtection } from "@/hooks/my-profile/useAccountProtection";
import { useMyPasswordChange } from "@/hooks/my-profile/useMyPasswordChange";
import { useSignInHistory } from "@/hooks/my-profile/useSignInHistory";
import { myDevices } from "@/lib/api/devices";
import { profileApi } from "@/lib/api/profile";

export default function StaffProfileView() {
  useSetPageHeader("My profile", "Your details, sign-ins and devices.");
  const { user, tenant } = useAuth();
  const history = useSignInHistory(profileApi.signIns);
  const password = useMyPasswordChange();
  const protection = useAccountProtection({
    emailVerified: Boolean(user?.email_verified),
    passwordChangedAt: user?.password_changed_at,
    failedThisWeek: history.failedThisWeek,
    historyLoaded: !history.loading,
  });
  if (!user) return null;
  const agencyName = user.role === "super_admin" ? undefined : tenant?.name;

  return (
    <div className="space-y-6 pb-10">
      <StaffProfileHero user={user} agencyName={agencyName} protection={protection} />
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-3">
        <div className="min-w-0 space-y-6">
          <StaffDetailsCard user={user} agencyName={agencyName} />
          <ProtectionCard protection={protection} />
        </div>
        <div className="min-w-0 space-y-6 xl:col-span-2">
          <SignInActivityCard history={history} />
          <PasswordCard form={password} neverAsks="your team" />
          <RememberedDevicesCard source={myDevices} checkboxLabel="Remember me on this device" />
        </div>
      </div>
    </div>
  );
}
