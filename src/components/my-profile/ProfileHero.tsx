// src/components/my-profile/ProfileHero.tsx
// The top of My Profile: who you are, at a glance, and how well protected
// the account is. Shared by agency staff and partners.
import type { ReactNode } from "react";
import type { Icon } from "@phosphor-icons/react";
import ProtectionRing from "@/components/my-profile/ProtectionRing";
import type { AccountProtection } from "@/hooks/my-profile/useAccountProtection";

export interface HeroFact {
  icon: Icon;
  label: string;
  tone?: "success" | "warning" | "neutral";
}

interface ProfileHeroProps {
  name: string;
  /** The round photo (or initials). */
  photo: ReactNode;
  /** e.g. a "change photo" button, placed on the photo. */
  photoAction?: ReactNode;
  /** Small line on the brand band, e.g. "Agency owner". */
  eyebrow: string;
  /** Under the name, e.g. "Fleet lead · Panda Rentals". */
  subtitle?: string;
  facts: HeroFact[];
  /** Left out when the viewer isn't allowed to see this account's security. */
  protection?: AccountProtection;
  /** Optional buttons for someone viewing this profile, e.g. call or an actions menu. */
  actions?: ReactNode;
  /** Optional label on the ring card; defaults to "Account protection". */
  protectionLabel?: string;
  /** Words for each ring level, e.g. "Ready" for a client; defaults to Strong / Good / Needs attention. */
  levelText?: Record<AccountProtection["level"], string>;
  /** Where the ring links to; defaults to the protection card. */
  ringHref?: string;
}

const LEVEL_TEXT = { strong: "Strong", good: "Good", attention: "Needs attention" } as const;
const LEVEL_TONE = { strong: "text-success-text", good: "text-primary", attention: "text-warning-text" } as const;
const FACT_TONE = {
  success: "border-success-border bg-success-bg text-success-text",
  warning: "border-warning-border bg-warning-bg text-warning-text",
  neutral: "border-surface-border bg-surface-sunken text-ink-secondary",
} as const;

export default function ProfileHero({
  name,
  photo,
  photoAction,
  eyebrow,
  subtitle,
  facts,
  protection,
  actions,
  protectionLabel = "Account protection",
  levelText = LEVEL_TEXT,
  ringHref = "#protection",
}: ProfileHeroProps) {
  return (
    <section className="min-w-0 rounded-ui border border-surface-border bg-surface shadow-card">
      <div className="relative h-28 overflow-hidden rounded-t-ui bg-gradient-brand sm:h-36">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-on-brand/10 blur-2xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-28 left-1/3 h-56 w-56 rounded-full bg-on-brand/10 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-12 top-8 hidden h-24 w-24 rounded-full border border-on-brand/20 sm:block"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-20 top-16 hidden h-10 w-10 rounded-full border border-on-brand/20 sm:block"
        />
        <p className="relative px-6 pt-5 text-xs font-semibold uppercase tracking-widest text-on-brand/85 sm:px-8 sm:pt-6">
          {eyebrow}
        </p>
      </div>

      <div className="px-6 pb-6 sm:px-8 sm:pb-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end">
          <div className="relative -mt-12 w-fit shrink-0 rounded-full bg-surface p-1.5 shadow-lg sm:-mt-14">
            {photo}
            {photoAction}
          </div>

          <div className="min-w-0 flex-1 sm:pb-1">
            <h1 className="truncate text-2xl font-bold tracking-tight text-ink-primary sm:text-3xl" title={name}>
              {name}
            </h1>
            {subtitle && <p className="mt-1 truncate text-sm text-ink-muted">{subtitle}</p>}
          </div>

          {protection && (
            <a
              href={ringHref}
              className="flex items-center gap-3 rounded-ui border border-surface-border bg-surface-sunken px-4 py-3 transition-colors hover:border-surface-border-strong"
            >
              <ProtectionRing score={protection.score} total={protection.total} level={protection.level} />
              <span className="min-w-0">
                <span className="block text-xs font-medium text-ink-muted">{protectionLabel}</span>
                <span
                  className={`block text-base font-bold ${protection.ready ? LEVEL_TONE[protection.level] : "text-ink-subtle"}`}
                >
                  {protection.ready ? levelText[protection.level] : "Checking..."}
                </span>
              </span>
            </a>
          )}
        </div>

        {(facts.length > 0 || actions) && (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <ul className="flex flex-wrap gap-2">
              {facts.map(({ icon: FactIcon, label, tone = "neutral" }) => (
                <li
                  key={label}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${FACT_TONE[tone]}`}
                >
                  <FactIcon size={14} weight="bold" aria-hidden="true" />
                  {label}
                </li>
              ))}
            </ul>
            {actions && <div className="shrink-0">{actions}</div>}
          </div>
        )}
      </div>
    </section>
  );
}
