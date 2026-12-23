// src/components/agency-partners/list/InviteButton.tsx
import { UserPlus } from "@phosphor-icons/react";

export default function InviteButton({ onClick, fullWidth = false }: { onClick: () => void; fullWidth?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`btn-primary h-10 px-4 rounded-ui text-sm font-bold flex items-center justify-center gap-2 shrink-0 ${fullWidth ? "w-full" : ""}`}
    >
      <UserPlus size={16} weight="bold" aria-hidden="true" />
      Invite partner
    </button>
  );
}
