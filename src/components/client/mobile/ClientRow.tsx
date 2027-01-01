// src/components/client/mobile/ClientRow.tsx
"use client";

import {
  Phone,
  WhatsappLogo,
  CheckCircle as CheckCircle2,
  Circle,
  DotsThreeVertical as MoreVertical,
} from "@phosphor-icons/react/ssr";
import { getInitials, getWhatsAppNumber } from "./helpers";
import { licenceStatus, verificationStatus } from "@/lib/status";
import { getClientDisplayName } from "@/lib/client-name";
import type { ClientListItem } from "./types";
import StatusBadge from "@/components/ui/StatusBadge";
import { clientAvatarStatus } from "@/lib/clients/avatar";
import { invitedStatusInfo } from "@/lib/clients/invited";
import { DRIVING_ARRANGEMENT } from "@/components/client/DrivingArrangementPill";
import { displayPhone } from "@/lib/phone";

// Call and WhatsApp chips: one look and height, each as wide as its words.
const CHIP =
  "inline-flex items-center gap-1.5 h-7 px-2.5 rounded-ui bg-[var(--color-surface-hover)] hover:bg-[var(--color-surface-border)] transition-colors text-2xs font-bold text-[var(--color-ink)]";

interface ClientRowProps {
  client: ClientListItem;
  index: number;
  total: number;
  isSelected: boolean;
  isSelecting: boolean;
  onTouchStart: (e: React.TouchEvent) => void;
  onTouchMove: (e: React.TouchEvent) => void;
  onTouchEnd: () => void;
  onClick: () => void;
}

export default function ClientRow({
  client,
  index,
  total,
  isSelected,
  isSelecting,
  onTouchStart,
  onTouchMove,
  onTouchEnd,
  onClick,
}: ClientRowProps) {
  const phone = client.phone || "";
  const waNumber = getWhatsAppNumber(client.phone);
  const isVerified = client.verification_status === "verified";
  const isSuspended = client.status === "suspended";
  const displayName = getClientDisplayName(client.full_name);

  const avatar = clientAvatarStatus(client, client.booking_state);

  const renderDL = () => {
    if (client.driving_arrangement === "own_driver") {
      return <StatusBadge {...DRIVING_ARRANGEMENT.own_driver} size="sm" />;
    }
    if (client.driving_arrangement === "chauffeur") {
      return <StatusBadge {...DRIVING_ARRANGEMENT.chauffeur} size="sm" />;
    }
    return <StatusBadge look="label" size="sm" {...licenceStatus(client.dl_expiry)} />;
  };

  return (
    <div
      data-selection-zone
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
      onClick={onClick}
      className={`relative flex items-start gap-3 w-full py-3 px-3 transition-colors select-none ${
        isSuspended ? "opacity-50" : "hover:bg-[var(--color-surface-hover)]/40"
      }`}
    >
      {index !== total - 1 && (
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[80%] h-px bg-gradient-to-r from-transparent via-[var(--color-surface-border)] to-transparent" />
      )}

      {/* Avatar — tint communicates status */}
      <div className="relative flex-shrink-0">
        <div
          className={`w-12 h-12 rounded-ui border overflow-hidden flex items-center justify-center font-bold text-sm ${avatar.className}`}
          title={avatar.label}
        >
          {getInitials(displayName)}
        </div>
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="text-sm font-bold text-[var(--color-ink)] truncate tracking-tight">{displayName}</span>
        </div>

        <div className="flex items-center gap-3 mt-1 flex-wrap">
          <StatusBadge
            look="label"
            size="sm"
            {...(client.is_invited ? invitedStatusInfo(client) : verificationStatus(client))}
          />
          {isVerified && renderDL()}
        </div>

        <div className="flex items-center gap-2 mt-1.5 flex-wrap">
          {phone ? (
            <>
              <a
                href={`tel:${phone.replace(/\s/g, "")}`}
                aria-label={`Call ${displayPhone(phone)}`}
                onClick={(e) => e.stopPropagation()}
                className={CHIP}
              >
                <Phone size={12} className="text-[var(--color-ink-muted)] flex-shrink-0" aria-hidden="true" />
                Call
              </a>

              {waNumber && (
                <a
                  href={`https://wa.me/${waNumber}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className={CHIP}
                >
                  <WhatsappLogo
                    size={12}
                    weight="fill"
                    className="text-[var(--color-whatsapp)] flex-shrink-0"
                    aria-hidden="true"
                  />
                  WhatsApp
                </a>
              )}
            </>
          ) : (
            <span className="text-xs text-[var(--color-ink-subtle)] italic">No phone</span>
          )}
        </div>
      </div>

      {isSelecting ? (
        <div className="flex-shrink-0 self-center pl-1">
          {isSelected ? (
            <CheckCircle2 size={22} className="text-[var(--color-primary)]" weight="regular" aria-hidden="true" />
          ) : (
            <Circle size={22} className="text-[var(--color-ink-subtle)]" weight="light" aria-hidden="true" />
          )}
        </div>
      ) : (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onClick();
          }}
          aria-label={`Actions for ${displayName || "client"}`}
          className="flex-shrink-0 self-center -mr-1 w-8 h-8 rounded-ui flex items-center justify-center text-[var(--color-ink-subtle)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface-hover)] transition-colors active:scale-95"
        >
          <MoreVertical size={18} weight="regular" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
