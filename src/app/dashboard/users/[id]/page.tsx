// src/app/dashboard/users/[id]/page.tsx
// A team member's profile, as an agency owner or admin sees it.
"use client";

import TeamMemberView from "@/components/team-member/TeamMemberView";

export default function TeamMemberPage() {
  return <TeamMemberView viewer="agency" />;
}
