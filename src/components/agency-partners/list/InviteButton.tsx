// src/components/agency-partners/list/InviteButton.tsx
// The partners toolbar's "Invite partner" action (shared PrimaryActionButton).
import { UserPlus } from "@phosphor-icons/react";
import PrimaryActionButton from "@/components/ui/PrimaryActionButton";

export default function InviteButton({ onClick, fullWidth = false }: { onClick: () => void; fullWidth?: boolean }) {
  return (
    <PrimaryActionButton icon={UserPlus} onClick={onClick} fullWidth={fullWidth}>
      Invite partner
    </PrimaryActionButton>
  );
}
