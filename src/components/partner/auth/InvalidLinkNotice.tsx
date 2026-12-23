// src/components/partner/auth/InvalidLinkNotice.tsx
// Shown when a setup or reset link is missing its email or token.
import FormAlert from "@/components/auth/FormAlert";
import AuthFooterLink from "@/components/auth/AuthFooterLink";

export default function InvalidLinkNotice({
  message,
  action,
}: {
  message: string;
  action: { href: string; label: string };
}) {
  return (
    <div className="space-y-4">
      <FormAlert tone="error">{message}</FormAlert>
      <div className="text-center text-xs">
        <AuthFooterLink href={action.href} label={action.label} />
      </div>
    </div>
  );
}
