// src/components/users/AddUserButton.tsx
// The team table's "Add Member" action, in two steps like New Booking:
//   1. what kind of member: Admin or Operational staff;
//   2. how: add them yourself (you set the password) or invite them with a link.
// The window that opens already knows the role, so it does not ask again.
"use client";

import { UserPlus, LinkSimple, Shield, Briefcase } from "@phosphor-icons/react/ssr";
import PrimaryActionButton, { type PrimaryActionOption } from "@/components/ui/PrimaryActionButton";
import type { TeamRoleChoice } from "@/components/users/RoleChoiceSummary";

interface AddUserButtonProps {
  onQuickAdd: (role: TeamRoleChoice) => void;
  onInvite: (role: TeamRoleChoice) => void;
}

export default function AddUserButton({ onQuickAdd, onInvite }: AddUserButtonProps) {
  const howOptions = (role: TeamRoleChoice): PrimaryActionOption[] => [
    {
      id: `${role}-manual`,
      label: "Add manually",
      description: "You fill in their details and password",
      icon: UserPlus,
      onSelect: () => onQuickAdd(role),
    },
    {
      id: `${role}-invite`,
      label: "Invite with a link",
      description: "They set up their own account",
      icon: LinkSimple,
      onSelect: () => onInvite(role),
    },
  ];

  return (
    <PrimaryActionButton
      icon={UserPlus}
      fullWidth="phone"
      menu={[
        {
          id: "admin",
          label: "New Admin",
          description: "Leadership & management",
          icon: Shield,
          next: { prompt: "How do you want to add them?", options: howOptions("admin") },
        },
        {
          id: "staff",
          label: "Operational staff",
          description: "Day-to-day operations",
          icon: Briefcase,
          next: { prompt: "How do you want to add them?", options: howOptions("staff") },
        },
      ]}
    >
      Add Member
    </PrimaryActionButton>
  );
}
