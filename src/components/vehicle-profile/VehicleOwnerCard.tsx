// src/components/vehicle-profile/VehicleOwnerCard.tsx
// For partner-owned cars (agency admins only): who owns it and what the agency pays them.
import Link from "next/link";
import { Handshake, Phone } from "@phosphor-icons/react";
import { format } from "date-fns";
import Avatar from "@/components/ui/Avatar";
import PortalCard from "@/components/partner/shared/PortalCard";
import { formatMoney } from "@/lib/fleet/constants";
import type { VehicleOwner } from "@/lib/api/vehicleProfile";
import PersonName from "@/components/ui/PersonName";

export default function VehicleOwnerCard({ owner }: { owner: VehicleOwner }) {
  const since = owner.earns_from ?? owner.assigned_at;
  return (
    <PortalCard icon={Handshake} title="Partner car" description="Owned by a partner. Only admins see this.">
      <div className="flex items-center gap-3">
        <Avatar name={owner.full_name} size="md" />
        <div className="min-w-0 flex-1">
          <Link
            href={`/dashboard/partners/${owner.partner_id}`}
            className="block truncate text-sm font-semibold text-ink-primary hover:text-primary hover:underline"
          >
            <PersonName name={owner.full_name} />
          </Link>
          {since && <p className="text-xs text-ink-muted">Earning since {format(new Date(since), "d MMM yyyy")}</p>}
        </div>
        {owner.phone_number && (
          <a
            href={`tel:${owner.phone_number}`}
            aria-label={`Call ${owner.full_name}`}
            className="flex h-9 w-9 items-center justify-center rounded-ui border border-surface-border text-ink-muted transition-colors hover:bg-surface-hover hover:text-primary"
          >
            <Phone size={18} weight="bold" aria-hidden="true" />
          </a>
        )}
      </div>
      <div className="mt-4 rounded-ui bg-surface-sunken px-4 py-3">
        <p className="text-xs font-medium text-ink-muted">You pay them</p>
        <p className="text-lg font-bold text-ink-primary">
          {formatMoney(owner.rate)}{" "}
          <span className="text-sm font-medium text-ink-muted">
            per {owner.rate_type === "monthly" ? "month" : "day"}
          </span>
        </p>
      </div>
    </PortalCard>
  );
}
