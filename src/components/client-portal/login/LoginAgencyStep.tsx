// src/components/client-portal/login/LoginAgencyStep.tsx
// Shared login, step 3: choose the agency (when there are several) and enter its password.
import type { FormEvent } from "react";
import { CheckCircle } from "@phosphor-icons/react";
import FormAlert from "@/components/auth/FormAlert";
import PasswordField from "@/components/auth/PasswordField";
import SubmitButton from "@/components/auth/SubmitButton";
import type { AgencyChoice } from "@/lib/api/clientPortalLogin";
import AgencyBadge, { AgencyMark } from "./AgencyBadge";

interface LoginAgencyStepProps {
  agencies: AgencyChoice[];
  tenantId: number | null;
  onTenantChange: (tenantId: number) => void;
  password: string;
  onPasswordChange: (value: string) => void;
  onSubmit: (event: FormEvent) => void;
  onStartOver: () => void;
  submitting: boolean;
  error: string | null;
}

export default function LoginAgencyStep({
  agencies,
  tenantId,
  onTenantChange,
  password,
  onPasswordChange,
  onSubmit,
  onStartOver,
  submitting,
  error,
}: LoginAgencyStepProps) {
  const single = agencies.length === 1 ? agencies[0] : null;

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {single ? (
        <AgencyBadge name={single.name} logoUrl={single.logo_url} />
      ) : (
        <fieldset className="space-y-2">
          <legend className="block text-[10px] font-semibold uppercase tracking-wider text-ink-muted mb-1.5">
            Choose your agency
          </legend>
          {agencies.map((agency) => {
            const selected = agency.tenant_id === tenantId;
            return (
              <label
                key={agency.tenant_id}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl border cursor-pointer transition-colors ${
                  selected
                    ? "border-primary bg-primary-muted"
                    : "border-surface-border bg-surface hover:bg-surface-hover"
                }`}
              >
                <input
                  type="radio"
                  name="agency"
                  value={agency.tenant_id}
                  checked={selected}
                  onChange={() => onTenantChange(agency.tenant_id)}
                  className="sr-only"
                />
                <AgencyMark name={agency.name} logoUrl={agency.logo_url} />
                <span className="flex-1 text-sm font-semibold text-ink-primary truncate">{agency.name}</span>
                {selected && <CheckCircle size={18} weight="fill" className="text-primary" aria-hidden="true" />}
              </label>
            );
          })}
        </fieldset>
      )}

      <PasswordField
        label="Password"
        value={password}
        onChange={(e) => onPasswordChange(e.target.value)}
        placeholder={single ? `Your ${single.name} password` : "Password for the agency you chose"}
        autoComplete="current-password"
        autoFocus={Boolean(single)}
        required
      />

      {error && <FormAlert tone="error">{error}</FormAlert>}

      <SubmitButton loading={submitting} loadingLabel="Signing in..." disabled={tenantId === null}>
        Sign In
      </SubmitButton>

      <p className="text-center text-xs">
        <button type="button" onClick={onStartOver} className="text-ink-muted hover:text-ink-primary font-semibold">
          Start again
        </button>
      </p>
    </form>
  );
}
