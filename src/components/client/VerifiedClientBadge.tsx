import { ShieldCheck } from "@phosphor-icons/react/ssr";

interface VerifiedClientBadgeProps {
  size?: "sm" | "md";
}

/** Shared premium verification marker for client list and profile surfaces. */
export default function VerifiedClientBadge({ size = "sm" }: VerifiedClientBadgeProps) {
  const dimensions = size === "md" ? "h-6 w-6" : "h-5 w-5";
  const iconSize = size === "md" ? 14 : 12;

  return (
    <span
      className={`inline-flex ${dimensions} shrink-0 items-center justify-center rounded-full border border-success-border bg-success-bg text-success-text shadow-sm`}
      aria-label="Verified client"
      title="Verified client"
    >
      <ShieldCheck size={iconSize} weight="bold" aria-hidden="true" />
    </span>
  );
}
