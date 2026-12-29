// src/components/my-profile/ProfileHero.tsx
// The top of My Profile: who you are, at a glance, and how well protected
// the account is. Shared by agency staff and partners.
import type { ReactNode } from "react";
import type { Icon } from "@phosphor-icons/react";
import ProtectionRing from "@/components/my-profile/ProtectionRing";
import PersonName from "@/components/ui/PersonName";
import type { AccountProtection } from "@/hooks/my-profile/useAccountProtection";

export interface HeroFact {
  icon: Icon;
  label: string;
  tone?: "success" | "warning" | "neutral";
  /** Tooltip with the reason, e.g. why a client shows as Inactive. */
  hint?: string;
  /** Banner layout on phones: show this pill on the subtitle line instead of the list. */
  besideSubtitle?: boolean;
}

interface ProfileHeroProps {
  name: string;
  /** A person's profile: on phones only their first and last name show. */
  person?: boolean;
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
  /** What the middle of the ring says; defaults to "score/total" (e.g. "87" for a score out of 100). */
  ringText?: string;
  /**
   * Phones only, "banner": the ring sits inside the brand-colour banner (gold, no card of its own),
   * `phoneMenu` sits beside the name, and the actions row spans the full width.
   */
  phoneLayout?: "banner";
  /** With phoneLayout "banner": the ⋮ menu shown to the right of the name on phones. */
  phoneMenu?: ReactNode;
}

const LEVEL_TEXT = { strong: "Strong", good: "Good", attention: "Needs attention" } as const;
const LEVEL_TONE = { strong: "text-success-text", good: "text-primary", attention: "text-warning-text" } as const;
const FACT_TONE = {
  success: "border-success-border bg-success-bg text-success-text",
  warning: "border-warning-border bg-warning-bg text-warning-text",
  neutral: "border-surface-border bg-surface-sunken text-ink-secondary",
} as const;

function FactPill({ fact, className = "" }: { fact: HeroFact; className?: string }) {
  const { icon: FactIcon, label, tone = "neutral", hint } = fact;
  return (
    <span
      title={hint}
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${FACT_TONE[tone]} ${className}`}
    >
      <FactIcon size={14} weight="bold" aria-hidden="true" />
      {label}
    </span>
  );
}

export default function ProfileHero({
  name,
  person = false,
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
  ringText,
  phoneLayout,
  phoneMenu,
}: ProfileHeroProps) {
  const banner = phoneLayout === "banner";
  /** Pills that sit on the subtitle line on phones (banner layout only). */
  const moved = (fact: HeroFact) => banner && Boolean(subtitle) && Boolean(fact.besideSubtitle);
  const besideSubtitle = facts.filter(moved);
  const levelWord = protection ? (protection.ready ? levelText[protection.level] : "Checking...") : "";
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
        {protection && banner && (
          // Centred on the right of the banner; on very narrow phones a little smaller and up top, clear of the photo.
          <a
            href={ringHref}
            className="absolute right-5 top-1/2 flex -translate-y-1/2 items-center gap-3 rounded-ui focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-on-brand/60 max-[380px]:right-4 max-[380px]:top-3 max-[380px]:translate-y-0 max-[380px]:gap-2 sm:hidden"
          >
            <ProtectionRing
              score={protection.score}
              total={protection.total}
              level={protection.level}
              onBrand
              sizeClass="h-16 w-16 max-[380px]:h-12 max-[380px]:w-12"
              text={ringText}
            />
            <span className="min-w-0">
              <span className="block text-xs font-medium text-on-brand/80 max-[380px]:text-2xs">{protectionLabel}</span>
              <span className="block text-base font-bold text-secondary-light drop-shadow-sm max-[380px]:text-sm">
                {levelWord}
              </span>
            </span>
          </a>
        )}
      </div>

      <div className="px-6 pb-6 sm:px-8 sm:pb-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end">
          <div className="relative -mt-12 w-fit shrink-0 rounded-full bg-surface p-1.5 shadow-lg sm:-mt-14">
            {photo}
            {photoAction}
          </div>

          <div className="flex min-w-0 flex-1 items-center gap-3 sm:pb-1">
            <div className="min-w-0 flex-1">
              <h1 className="truncate text-2xl font-bold tracking-tight text-ink-primary sm:text-3xl" title={name}>
                {person ? <PersonName name={name} /> : name}
              </h1>
              {subtitle && (
                <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
                  <p className="min-w-0 truncate text-sm text-ink-muted">{subtitle}</p>
                  {banner &&
                    besideSubtitle.map((fact) => <FactPill key={fact.label} fact={fact} className="sm:hidden" />)}
                </div>
              )}
            </div>
            {banner && phoneMenu && <div className="shrink-0 sm:hidden">{phoneMenu}</div>}
          </div>

          {protection && (
            <a
              href={ringHref}
              className={`${banner ? "hidden sm:flex" : "flex"} items-center gap-3 rounded-ui border border-surface-border bg-surface-sunken px-4 py-3 transition-colors hover:border-surface-border-strong`}
            >
              <ProtectionRing
                score={protection.score}
                total={protection.total}
                level={protection.level}
                text={ringText}
              />
              <span className="min-w-0">
                <span className="block text-xs font-medium text-ink-muted">{protectionLabel}</span>
                <span
                  className={`block text-base font-bold ${protection.ready ? LEVEL_TONE[protection.level] : "text-ink-subtle"}`}
                >
                  {levelWord}
                </span>
              </span>
            </a>
          )}
        </div>

        {(facts.length > 0 || actions) && (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <ul className="flex flex-wrap gap-2">
              {facts.map((fact) => (
                <li key={fact.label} className={moved(fact) ? "hidden sm:flex" : "flex"}>
                  <FactPill fact={fact} />
                </li>
              ))}
            </ul>
            {actions && <div className={banner ? "w-full sm:w-auto sm:shrink-0" : "shrink-0"}>{actions}</div>}
          </div>
        )}
      </div>
    </section>
  );
}
