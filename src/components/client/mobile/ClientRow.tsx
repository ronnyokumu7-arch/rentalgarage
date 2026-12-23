// src/components/client/mobile/ClientRow.tsx
"use client";

import {
  Phone,
  ChatCircle as MessageCircle,
  CreditCard,
  CheckCircle as CheckCircle2,
  Circle,
  DotsThreeVertical as MoreVertical,
  ShieldCheck,
} from "@phosphor-icons/react/ssr";
import { getInitials, getWhatsAppNumber, getDLStatus } from "./helpers";
import { getClientDisplayName } from "@/lib/client-name";
import type { ClientListItem } from "./types";
import StatusBadge from "@/components/ui/StatusBadge";
import { clientAvatarStatus } from "@/lib/clients/avatar";
import { DRIVING_ARRANGEMENT } from "@/components/client/DrivingArrangementPill";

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

  const dl = getDLStatus(client.dl_expiry);
  const avatar = clientAvatarStatus(client, client.booking_state);

  const renderDL = () => {
    if (client.driving_arrangement === "own_driver") {
      return <StatusBadge {...DRIVING_ARRANGEMENT.own_driver} size="sm" />;
    }
    if (client.driving_arrangement === "chauffeur") {
      return <StatusBadge {...DRIVING_ARRANGEMENT.chauffeur} size="sm" />;
    }
    return <StatusBadge look="label" label={dl.label} tone={dl.tone} icon={CreditCard} size="sm" />;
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

        {isVerified ? (
          <div className="flex items-center gap-3 mt-1 flex-wrap">
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              <CreditCard size={11} className="flex-shrink-0" aria-hidden="true" />
              ID verified
            </span>
            {renderDL()}
          </div>
        ) : (
          <div
            className={`flex items-center gap-1 mt-1 text-xs font-semibold ${
              client.verification_status === "rejected"
                ? "text-rose-600 dark:text-rose-400"
                : client.verification_status === "under_review"
                  ? "text-amber-600 dark:text-amber-400"
                  : client.verification_status === "sent"
                    ? "text-sky-600 dark:text-sky-400"
                    : client.status === "pending"
                      ? "text-violet-600 dark:text-violet-400"
                      : "text-[var(--color-ink-subtle)]"
            }`}
          >
            {client.verification_status === "rejected" ? (
              "Verification rejected"
            ) : client.verification_status === "under_review" ? (
              "Verification under review"
            ) : client.verification_status === "sent" ? (
              "Verification link sent"
            ) : client.status === "pending" ? (
              <>
                <ShieldCheck size={12} className="flex-shrink-0" aria-hidden="true" />
                Review &amp; verify client
              </>
            ) : (
              "Verification not started"
            )}
          </div>
        )}

        <div className="flex items-center gap-2 mt-1.5 flex-wrap">
          {phone ? (
            <>
              <a
                href={`tel:${phone.replace(/\s/g, "")}`}
                onClick={(e) => e.stopPropagation()}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-ui bg-[var(--color-surface-hover)] hover:bg-[var(--color-surface-border)] transition-colors text-2xs font-bold text-[var(--color-ink)]"
              >
                <Phone size={10} className="text-[var(--color-ink-muted)] flex-shrink-0" aria-hidden="true" />
                <span className="font-mono tracking-tight whitespace-nowrap">{phone}</span>
              </a>

              {waNumber && (
                <a
                  href={`https://wa.me/${waNumber}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-ui bg-[var(--color-surface-hover)] hover:bg-[var(--color-surface-border)] transition-colors text-2xs font-bold text-[var(--color-ink)]"
                >
                  <MessageCircle size={10} className="text-[var(--color-ink-muted)] flex-shrink-0" aria-hidden="true" />
                  Message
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
