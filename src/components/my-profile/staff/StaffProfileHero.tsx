// src/components/my-profile/staff/StaffProfileHero.tsx
// A staff member's profile header, with a button to change their photo.
"use client";

import { CalendarCheck, Camera, CheckCircle, Clock, WarningCircle } from "@phosphor-icons/react";
import { format, formatDistanceToNow } from "date-fns";
import Avatar from "@/components/ui/Avatar";
import SecureImage from "@/components/ui/SecureImage";
import ProfileHero, { type HeroFact } from "@/components/my-profile/ProfileHero";
import { useProfilePhoto } from "@/hooks/my-profile/useProfilePhoto";
import type { AccountProtection } from "@/hooks/my-profile/useAccountProtection";
import { roleLabel } from "@/lib/profile/roles";
import type { User } from "@/lib/types";

interface Props {
  user: User;
  agencyName?: string;
  protection: AccountProtection;
}

export default function StaffProfileHero({ user, agencyName, protection }: Props) {
  const photo = useProfilePhoto();
  const role = roleLabel(user);

  const facts: HeroFact[] = [
    user.email_verified
      ? { icon: CheckCircle, label: "Email confirmed", tone: "success" }
      : { icon: WarningCircle, label: "Email not confirmed", tone: "warning" },
  ];
  if (user.created_at)
    facts.push({ icon: CalendarCheck, label: `Member since ${format(new Date(user.created_at), "MMM yyyy")}` });
  if (user.last_login_at)
    facts.push({
      icon: Clock,
      label: `Signed in ${formatDistanceToNow(new Date(user.last_login_at), { addSuffix: true })}`,
    });

  const initials = <Avatar name={user.full_name} size="2xl" />;
  const subtitle = [user.job_title || role, agencyName].filter(Boolean).join(" · ");

  return (
    <div className="space-y-3">
      <ProfileHero
        name={user.full_name}
        person
        eyebrow={role}
        subtitle={subtitle}
        facts={facts}
        protection={protection}
        photo={
          user.avatar_url ? (
            <SecureImage
              src={user.avatar_url}
              alt={user.full_name}
              className="h-24 w-24 rounded-full object-cover sm:h-28 sm:w-28"
              fallback={initials}
            />
          ) : (
            initials
          )
        }
        photoAction={
          <>
            <button
              type="button"
              onClick={photo.choose}
              disabled={photo.uploading}
              aria-label="Change your photo"
              className="absolute bottom-1 right-1 flex h-9 w-9 items-center justify-center rounded-full border-2 border-surface bg-primary text-on-brand shadow-md transition-transform hover:scale-105 disabled:opacity-60"
            >
              {photo.uploading ? (
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-on-brand/40 border-t-on-brand" />
              ) : (
                <Camera size={16} weight="bold" aria-hidden="true" />
              )}
            </button>
            <input
              ref={photo.inputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => void photo.onFile(e)}
            />
          </>
        }
      />
      {photo.error && (
        <p
          role="alert"
          className="rounded-ui border border-danger-border bg-danger-bg px-4 py-3 text-sm text-danger-text"
        >
          {photo.error}
        </p>
      )}
    </div>
  );
}
