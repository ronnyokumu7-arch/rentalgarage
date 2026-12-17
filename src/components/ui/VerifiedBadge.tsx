// src/components/ui/VerifiedBadge.tsx
import { SealCheck } from "@phosphor-icons/react/ssr";

interface VerifiedBadgeProps {
  size?: "sm" | "md";
  /** Optional label — default "Verified" (used for title + aria-label). */
  label?: string;
}

/** Premium verified badge — filled seal with the app's theme purple. */
export default function VerifiedBadge({ size = "sm", label = "Verified" }: VerifiedBadgeProps) {
  const iconSize = size === "md" ? 18 : 15;

  return (
    <span
      className="inline-flex shrink-0 items-center justify-center text-[var(--color-primary)]"
      aria-label={label}
      title={label}
    >
      <SealCheck size={iconSize} weight="fill" aria-hidden="true" />
    </span>
  );
}
