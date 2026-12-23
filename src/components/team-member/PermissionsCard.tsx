// src/components/team-member/PermissionsCard.tsx
// What this person can do in the system, grouped like Settings › Team & Roles.
import Link from "next/link";
import { CheckCircle, Key, MinusCircle } from "@phosphor-icons/react";
import PortalCard from "@/components/partner/shared/PortalCard";
import type { PermissionCatalog } from "@/hooks/team-member/usePermissionCatalog";
import type { User } from "@/lib/types";

const ROLES_SETTINGS = "/dashboard/settings?tab=team&module=roles";

export default function PermissionsCard({
  user,
  catalog,
  showSettingsLink,
}: {
  user: User;
  catalog: PermissionCatalog;
  showSettingsLink: boolean;
}) {
  const granted = new Set(user.permissions ?? []);
  const isAdmin = user.role === "tenant_admin" || user.role === "super_admin";
  const count = catalog.allKeys.filter((k) => granted.has(k)).length;

  return (
    <div id="permissions" className="scroll-mt-24">
      <PortalCard
        icon={Key}
        title="Permissions"
        description={
          isAdmin
            ? "Admins can do everything in the agency."
            : catalog.matrix
              ? `What they can do: ${count} of ${catalog.allKeys.length}.`
              : "What they can do in the system."
        }
        footer={
          showSettingsLink && !isAdmin ? (
            <p className="text-xs text-ink-muted">
              Permissions follow the job.{" "}
              <Link href={ROLES_SETTINGS} className="font-semibold text-primary hover:underline">
                Change what each job can do
              </Link>
              , or apply a job&apos;s set when you edit their job.
            </p>
          ) : undefined
        }
      >
        {isAdmin ? (
          <p className="flex items-center gap-2 text-sm font-semibold text-success-text">
            <CheckCircle size={20} weight="fill" aria-hidden="true" /> Full access
          </p>
        ) : catalog.loading ? (
          <p className="text-sm text-ink-subtle">Loading permissions...</p>
        ) : catalog.failed || !catalog.matrix ? (
          <p className="text-sm text-ink-subtle">We couldn&apos;t load the permission list. Refresh to try again.</p>
        ) : (
          <div className="space-y-5">
            {Object.entries(catalog.matrix).map(([group, permissions]) => (
              <section key={group}>
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-subtle">{group}</h3>
                <ul className="space-y-1.5">
                  {permissions.map((p) => {
                    const has = granted.has(p.key);
                    const Icon = has ? CheckCircle : MinusCircle;
                    return (
                      <li
                        key={p.key}
                        className={`flex items-start gap-2 text-sm ${has ? "text-ink-primary" : "text-ink-subtle"}`}
                      >
                        <Icon
                          size={18}
                          weight={has ? "fill" : "regular"}
                          aria-hidden="true"
                          className={`mt-px shrink-0 ${has ? "text-success" : ""}`}
                        />
                        <span>{p.label}</span>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </div>
        )}
      </PortalCard>
    </div>
  );
}
