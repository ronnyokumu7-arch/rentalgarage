// src/components/client/invite/ClientInviteFields.tsx
// Who is being invited: first name, last name and phone (all required, the
// person can correct them in their link) and how long the link works. Used by
// Add Client → Invite and by "New link" on an Invited row.
"use client";

import PhoneNumberInput from "@/components/forms/PhoneNumberInput";

export interface InviteFormValue {
  first_name: string;
  last_name: string;
  phone: string;
  ttl_days: number;
}

export const EMPTY_INVITE: InviteFormValue = { first_name: "", last_name: "", phone: "", ttl_days: 7 };

export const inviteReady = (v: InviteFormValue) => !!v.first_name.trim() && !!v.last_name.trim() && !!v.phone.trim();

const TTL_OPTIONS = [
  { value: 1, label: "1 day" },
  { value: 7, label: "7 days" },
  { value: 14, label: "14 days" },
  { value: 30, label: "30 days" },
];

const INPUT =
  "w-full px-3 py-2.5 rounded-ui bg-[var(--color-surface)] border border-[var(--color-surface-border)] text-sm text-[var(--color-ink)] placeholder-[var(--color-ink-subtle)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/20 focus:border-[var(--color-primary)] transition-all";
const CAPTION = "block text-2xs font-bold uppercase tracking-wider text-[var(--color-ink-muted)] mb-1.5";

interface ClientInviteFieldsProps {
  value: InviteFormValue;
  onChange: (value: InviteFormValue) => void;
  /** Autofocus the first name (windows opened on purpose). */
  autoFocus?: boolean;
}

export default function ClientInviteFields({ value, onChange, autoFocus }: ClientInviteFieldsProps) {
  const set = (patch: Partial<InviteFormValue>) => onChange({ ...value, ...patch });

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label htmlFor="invite-first-name" className={CAPTION}>
            First name
          </label>
          <input
            id="invite-first-name"
            type="text"
            required
            autoFocus={autoFocus}
            autoComplete="off"
            value={value.first_name}
            onChange={(e) => set({ first_name: e.target.value })}
            placeholder="e.g. Grace"
            maxLength={120}
            className={INPUT}
          />
        </div>
        <div>
          <label htmlFor="invite-last-name" className={CAPTION}>
            Last name
          </label>
          <input
            id="invite-last-name"
            type="text"
            required
            autoComplete="off"
            value={value.last_name}
            onChange={(e) => set({ last_name: e.target.value })}
            placeholder="e.g. Njeri"
            maxLength={120}
            className={INPUT}
          />
        </div>
      </div>

      <div>
        <label htmlFor="invite-phone" className={CAPTION}>
          Phone
        </label>
        <PhoneNumberInput
          id="invite-phone"
          required
          value={value.phone}
          onChange={(phone) => set({ phone })}
          placeholder="Phone number"
          aria-label="Phone number"
        />
      </div>

      <div>
        <p className={CAPTION}>Link works for</p>
        <div className="flex flex-wrap gap-2">
          {TTL_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => set({ ttl_days: opt.value })}
              aria-pressed={value.ttl_days === opt.value}
              className={`px-3 py-1.5 rounded-ui text-xs font-bold transition-all border ${
                value.ttl_days === opt.value
                  ? "bg-[var(--color-primary)]/10 text-[var(--color-primary)] border-[var(--color-primary)]/30"
                  : "text-[var(--color-ink-muted)] border-[var(--color-surface-border)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface-hover)]"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
