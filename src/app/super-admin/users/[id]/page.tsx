// src/app/super-admin/users/[id]/page.tsx
// A user's profile, as the Rental Garage platform team sees it.
"use client";

import TeamMemberView from "@/components/team-member/TeamMemberView";

export default function PlatformUserPage() {
  return <TeamMemberView viewer="platform" />;
}
