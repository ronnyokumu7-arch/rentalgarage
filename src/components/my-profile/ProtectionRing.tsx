// src/components/my-profile/ProtectionRing.tsx
// A small ring that fills with each protection check that's done.
import type { ProtectionLevel } from "@/hooks/my-profile/useAccountProtection";

const TONE: Record<ProtectionLevel, string> = {
  strong: "text-success",
  good: "text-primary",
  attention: "text-warning",
};

const RADIUS = 28;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export default function ProtectionRing({
  score,
  total,
  level,
  onBrand = false,
  sizeClass = "h-16 w-16",
  text,
}: {
  score: number;
  total: number;
  level: ProtectionLevel;
  /** On the brand-colour banner: a gold ring and white number instead of the level colour on a card. */
  onBrand?: boolean;
  /** The ring's size classes; default 64px. */
  sizeClass?: string;
  /** What the middle says; defaults to "score/total". */
  text?: string;
}) {
  const filled = total > 0 ? (CIRCUMFERENCE * score) / total : 0;
  return (
    <div className={`relative shrink-0 ${sizeClass}`}>
      <svg viewBox="0 0 64 64" className={`-rotate-90 ${sizeClass}`} aria-hidden="true">
        <circle
          cx="32"
          cy="32"
          r={RADIUS}
          fill="none"
          strokeWidth="6"
          className={`stroke-current ${onBrand ? "text-on-brand/25" : "text-surface-border"}`}
        />
        <circle
          cx="32"
          cy="32"
          r={RADIUS}
          fill="none"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={`${filled} ${CIRCUMFERENCE}`}
          className={`stroke-current transition-[stroke-dasharray] duration-700 ${onBrand ? "text-secondary-light" : TONE[level]}`}
        />
      </svg>
      <span
        className={`absolute inset-0 flex items-center justify-center text-sm font-bold ${onBrand ? "text-on-brand" : "text-ink-primary"}`}
      >
        {text ?? `${score}/${total}`}
      </span>
    </div>
  );
}
