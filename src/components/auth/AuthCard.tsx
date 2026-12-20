// src/components/auth/AuthCard.tsx
// Centered card used by portal sign-in screens (client and partner portals).
import type { ReactNode } from "react";
import type { Icon } from "@phosphor-icons/react";

interface AuthCardProps {
  icon: Icon;
  title: string;
  subtitle?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}

export default function AuthCard({ icon: IconCmp, title, subtitle, children, footer }: AuthCardProps) {
  return (
    <div className="force-light min-h-screen flex items-center justify-center p-4 bg-bg">
      <div className="w-full max-w-md bg-surface rounded-2xl shadow-card p-8 border border-surface-border">
        <header className="mb-8 text-center">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-primary-muted mb-4">
            <IconCmp size={24} className="text-primary" weight="fill" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-bold text-ink-primary tracking-tight">{title}</h1>
          {subtitle && <p className="text-ink-muted mt-2 text-sm">{subtitle}</p>}
        </header>

        {children}

        {footer && <div className="mt-8 text-center text-xs text-ink-subtle">{footer}</div>}
      </div>
    </div>
  );
}
