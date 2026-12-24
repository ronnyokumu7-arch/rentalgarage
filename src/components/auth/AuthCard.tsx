// src/components/auth/AuthCard.tsx
// Centered card used by portal sign-in screens (client and partner portals).
// On an agency's own address (e.g. app.royride.com) it shows that agency's mark
// instead of the icon.
import type { ReactNode } from "react";
import type { Icon } from "@phosphor-icons/react";
import AgencyMarkOr from "@/components/brand/AgencyMarkOr";

interface AuthCardProps {
  icon: Icon;
  title: string;
  subtitle?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  /** Shown instead of the icon. Default: the agency's mark on its own address, else the icon. */
  mark?: ReactNode;
}

export default function AuthCard({ icon: IconCmp, title, subtitle, children, footer, mark }: AuthCardProps) {
  return (
    <div className="force-light min-h-screen flex items-center justify-center p-4 bg-bg">
      <div className="w-full max-w-md bg-surface rounded-ui shadow-card p-8 border border-surface-border">
        <header className="mb-8 text-center">
          {mark ?? (
            <AgencyMarkOr>
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-ui bg-primary-muted mb-4">
                <IconCmp size={24} className="text-primary" weight="fill" aria-hidden="true" />
              </div>
            </AgencyMarkOr>
          )}
          <h1 className="text-2xl font-bold text-ink-primary tracking-tight">{title}</h1>
          {subtitle && <p className="text-ink-muted mt-2 text-sm">{subtitle}</p>}
        </header>

        {children}

        {footer && <div className="mt-8 text-center text-xs text-ink-subtle">{footer}</div>}
      </div>
    </div>
  );
}
