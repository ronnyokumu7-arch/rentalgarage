// src/components/client/AddClientButton.tsx
// The clients table's "Add Client" action: a menu of client kinds (shared PrimaryActionButton).
"use client";

import { UserPlus, User, Buildings } from "@phosphor-icons/react/ssr";
import PrimaryActionButton from "@/components/ui/PrimaryActionButton";

interface AddClientButtonProps {
  /** Opens the add-client window (individual clients). */
  onClick: () => void;
  /** Opens the add-company window (corporate clients). */
  onAddCompany: () => void;
}

export default function AddClientButton({ onClick, onAddCompany }: AddClientButtonProps) {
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
          description: "A company and its staff drivers",
          icon: Buildings,
          onSelect: onAddCompany,
        },
      ]}
    >
      Add Client
    </PrimaryActionButton>
  );
}
