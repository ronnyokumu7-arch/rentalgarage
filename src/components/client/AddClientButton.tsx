// src/components/client/AddClientButton.tsx
// The clients table's "Add Client" action: a menu of client kinds (shared PrimaryActionButton).
"use client";

import { UserPlus, User, Buildings } from "@phosphor-icons/react/ssr";
import PrimaryActionButton from "@/components/ui/PrimaryActionButton";

interface AddClientButtonProps {
  /** Opens the add-client window (individual clients). */
  onClick: () => void;
}

export default function AddClientButton({ onClick }: AddClientButtonProps) {
  return (
    <PrimaryActionButton
      icon={UserPlus}
      fullWidth="phone"
      menu={[
        {
          id: "individual",
          label: "Individual Client",
          description: "Personal client account",
          icon: User,
          onSelect: onClick,
        },
        {
          id: "corporate",
          label: "Corporate Client",
          description: "Company / fleet account",
          icon: Buildings,
          disabled: true, // not built yet
          disabledReason: "Coming soon",
          onSelect: () => {},
        },
      ]}
    >
      Add Client
    </PrimaryActionButton>
  );
}
