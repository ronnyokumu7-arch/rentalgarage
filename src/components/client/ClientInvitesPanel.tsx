// src/components/client/ClientInvitesPanel.tsx
"use client";

import { APP_MESSAGES } from "@/lib/app-messages";
import { useCallback, useEffect, useState } from "react";
import {
  UserPlus,
  LinkSimple as Link2,
  Copy,
  Check,
  Envelope as Mail,
  X,
  CircleNotch as Loader2,
  Clock,
  Prohibit as Ban,
  ChatCircle as MessageCircle,
  User,
  Phone,
} from "@phosphor-icons/react/ssr";
import toast from "@/lib/notifications";
import { clientInvitesApi, ClientInvite } from "@/lib/api/clientInvites";
import { normalizePersonName } from "@/lib/client-name";
import OverlayPortal from "@/components/ui/OverlayPortal";
import StatusBadge from "@/components/ui/StatusBadge";
import type { StatusInfo } from "@/lib/status";
import { useLiveRefresh } from "@/hooks/useLiveRefresh";
import { copyText } from "@/lib/utils/clipboard";

const sectionClass = "bg-[var(--color-surface)] rounded-ui border border-[var(--color-surface-border)] p-4";

export default function ClientInvitesPanel() {
  const [invites, setInvites] = useState<ClientInvite[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);

  const [ttl, setTtl] = useState(7);
  const [expectedName, setExpectedName] = useState("");
  const [expectedPhone, setExpectedPhone] = useState("");

  const [shareInvite, setShareInvite] = useState<ClientInvite | null>(null);
  const [copied, setCopied] = useState(false);
  const [revokingId, setRevokingId] = useState<number | null>(null);
  const [confirmRevokeId, setConfirmRevokeId] = useState<number | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await clientInvitesApi.list();
      setInvites(res.data);
    } catch (err) {
      console.error("[ClientInvites] load failed:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);
  useLiveRefresh(load, true, ["client_invites"]);

  const linkFor = (inv: ClientInvite) => `${window.location.origin}/invite/${inv.token}`;

  const handleCreate = async () => {
    setCreating(true);
    try {
      // ✅ FIX: Reverted to positional arguments to match the API definition
      const res = await clientInvitesApi.create(
        ttl,
        normalizePersonName(expectedName) || undefined,
        expectedPhone.trim() || undefined
      );
      setShareInvite(res.data);
      setExpectedName("");
      setExpectedPhone("");
      await load();
      toast.success(APP_MESSAGES.inviteGenerated);
    } catch {
      toast.error(APP_MESSAGES.inviteGenerationFailed);
    } finally {
      setCreating(false);
    }
  };

  const handleCopy = async (inv: ClientInvite) => {
    await copyText(linkFor(inv));
    setCopied(true);
    toast.success(APP_MESSAGES.linkCopiedShort);
    setTimeout(() => setCopied(false), 2000);
  };

  const shareWhatsApp = (inv: ClientInvite) => {
    const text = encodeURIComponent(
      `Hi! Complete your rental onboarding here:\n${linkFor(inv)}\n(The link is single-use and expires ${new Date(inv.expires_at).toLocaleDateString()}.)`
    );
    window.open(`https://wa.me/?text=${text}`, "_blank");
  };

  const shareEmail = (inv: ClientInvite) => {
    const subject = encodeURIComponent("Your rental onboarding invitation");
    const body = encodeURIComponent(
      `Hi,\n\nComplete your onboarding here: ${linkFor(inv)}\n\nThis link is single-use and expires on ${new Date(inv.expires_at).toLocaleDateString()}.`
    );
    window.location.href = `mailto:?subject=${subject}&body=${body}`;
  };

  const handleRevoke = async (id: number) => {
    setRevokingId(id);
    try {
      await clientInvitesApi.revoke(id);
      await load();
    } catch {
      toast.error(APP_MESSAGES.toastFailedToRevokeInvite);
    } finally {
      setRevokingId(null);
      setConfirmRevokeId(null);
    }
  };

  const statusChip = (inv: ClientInvite): StatusInfo => {
    if (inv.status === "accepted") return { label: "Used", tone: "neutral", hint: "The client has used this link" };
    if (inv.status === "revoked") return { label: "Revoked", tone: "danger" };
    if (inv.is_expired) return { label: "Expired", tone: "warning" };
    return { label: "Live", tone: "success", hint: "The link still works" };
  };

  return (
    <section className={sectionClass}>
      <div className="flex flex-col gap-4 mb-4">
        <div>
          <h3 className="text-sm font-bold text-[var(--color-ink)] flex items-center gap-2">
            <UserPlus size={15} className="text-[var(--color-primary)]" aria-hidden="true" />
            Client Invites
          </h3>
          <p className="text-2xs text-[var(--color-ink-muted)] mt-0.5">
            Generate single-use onboarding links. Clients submit their own details for review.
          </p>
        </div>

        <div className="p-3 rounded-ui bg-[var(--color-surface-hover)]/50 border border-[var(--color-surface-border)] space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
            <div className="relative sm:col-span-1">
              <User
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-ink-subtle)] pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="text"
                value={expectedName}
                onChange={(e) => setExpectedName(e.target.value)}
                placeholder="Client name (optional)"
                maxLength={255}
                className="w-full pl-9 pr-3 py-2 rounded-ui bg-[var(--color-surface)] border border-[var(--color-surface-border)] text-xs text-[var(--color-ink)] placeholder-[var(--color-ink-subtle)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/20 focus:border-[var(--color-primary)] transition-all"
              />
            </div>
            <div className="relative sm:col-span-1">
              <Phone
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-ink-subtle)] pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="tel"
                value={expectedPhone}
                onChange={(e) => setExpectedPhone(e.target.value)}
                placeholder="Phone (optional)"
                maxLength={50}
                className="w-full pl-9 pr-3 py-2 rounded-ui bg-[var(--color-surface)] border border-[var(--color-surface-border)] text-xs text-[var(--color-ink)] placeholder-[var(--color-ink-subtle)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/20 focus:border-[var(--color-primary)] transition-all"
              />
            </div>
            <select
              value={ttl}
              onChange={(e) => setTtl(Number(e.target.value))}
              className="sm:col-span-1 px-3 py-2 rounded-ui border border-[var(--color-surface-border)] bg-[var(--color-surface)] text-xs text-[var(--color-ink)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/20 transition-all appearance-none"
            >
              <option value={1}>1 day</option>
              <option value={7}>7 days</option>
              <option value={14}>14 days</option>
              <option value={30}>30 days</option>
            </select>
            <button
              type="button"
              onClick={handleCreate}
              disabled={creating}
              className="sm:col-span-1 flex items-center justify-center gap-2 px-4 py-2 rounded-ui text-xs font-bold text-white bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] transition-all disabled:opacity-50"
            >
              {creating ? (
                <Loader2 size={14} className="animate-spin" aria-hidden="true" />
              ) : (
                <Link2 size={14} aria-hidden="true" />
              )}
              Generate Link
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-6">
          <Loader2 size={18} className="animate-spin text-[var(--color-ink-muted)]" aria-hidden="true" />
        </div>
      ) : invites.length === 0 ? (
        <p className="text-xs text-[var(--color-ink-subtle)] text-center py-6">
          No invites yet. Generate your first link above.
        </p>
      ) : (
        <div className="space-y-2">
          {invites.map((inv) => {
            const chip = statusChip(inv);
            return (
              <div
                key={inv.id}
                className="flex flex-col sm:flex-row sm:items-center gap-2 p-3 rounded-ui bg-[var(--color-surface-hover)] border border-[var(--color-surface-border)]"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    {inv.expected_name ? (
                      <div className="flex items-center gap-1.5 min-w-0 flex-1">
                        <User size={12} className="text-[var(--color-primary)] shrink-0" aria-hidden="true" />
                        <span className="text-xs font-bold text-[var(--color-ink)] truncate">{inv.expected_name}</span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <Link2 size={12} className="text-[var(--color-ink-subtle)] shrink-0" aria-hidden="true" />
                        <span className="text-xs font-mono text-[var(--color-ink)] truncate">
                          ...{inv.token.slice(-8)}
                        </span>
                      </div>
                    )}
                    <StatusBadge {...chip} size="sm" />
                  </div>

                  <div className="mt-1 flex items-center gap-3 text-2xs text-[var(--color-ink-subtle)]">
                    {inv.expected_phone && (
                      <div className="flex items-center gap-1">
                        <Phone size={9} aria-hidden="true" />
                        <span>{inv.expected_phone}</span>
                      </div>
                    )}
                    {inv.expected_name && (
                      <div className="flex items-center gap-1">
                        <Link2 size={9} aria-hidden="true" />
                        <span className="font-mono">...{inv.token.slice(-8)}</span>
                      </div>
                    )}
                  </div>

                  <p className="text-3xs text-[var(--color-ink-subtle)] mt-1 flex items-center gap-1">
                    <Clock size={9} aria-hidden="true" />
                    Expires {new Date(inv.expires_at).toLocaleDateString()} · Created{" "}
                    {new Date(inv.created_at).toLocaleDateString()}
                  </p>
                </div>

                {inv.is_live && (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setShareInvite(inv)}
                      title="Share"
                      className="p-1.5 rounded-ui text-[var(--color-ink-muted)] hover:text-[var(--color-primary)] hover:bg-[var(--color-primary)]/10 transition-colors"
                    >
                      <MessageCircle size={13} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopy(inv)}
                      title="Copy link"
                      className="p-1.5 rounded-ui text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface)] transition-colors"
                    >
                      {copied ? (
                        <Check size={13} className="text-emerald-500" aria-hidden="true" />
                      ) : (
                        <Copy size={13} aria-hidden="true" />
                      )}
                    </button>
                    {confirmRevokeId === inv.id ? (
                      <button
                        type="button"
                        onClick={() => handleRevoke(inv.id)}
                        disabled={revokingId === inv.id}
                        className="px-2 py-1 rounded-ui text-3xs font-bold text-white bg-rose-500 hover:bg-rose-600 transition-colors disabled:opacity-50"
                      >
                        {revokingId === inv.id ? "..." : "Confirm?"}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmRevokeId(inv.id)}
                        title="Revoke"
                        className="p-1.5 rounded-ui text-[var(--color-ink-muted)] hover:text-rose-500 hover:bg-rose-500/10 transition-colors"
                      >
                        <Ban size={13} aria-hidden="true" />
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {shareInvite && (
        <OverlayPortal onClose={() => setShareInvite(null)}>
          <div
            className="fixed inset-0 bg-black/60 z-[9999] flex items-end sm:items-center justify-center p-0 sm:p-4"
            onClick={() => setShareInvite(null)}
          >
            <div
              className="bg-[var(--color-surface)] rounded-t-ui sm:rounded-ui shadow-2xl w-full max-w-md border border-[var(--color-surface-border)] p-5"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-4">
                <h4 className="text-sm font-bold text-[var(--color-ink)]">Share Onboarding Link</h4>
                <button
                  type="button"
                  onClick={() => setShareInvite(null)}
                  className="p-1.5 rounded-ui text-[var(--color-ink-muted)] hover:bg-[var(--color-surface-hover)] transition-colors"
                >
                  <X size={16} aria-hidden="true" />
                </button>
              </div>

              <div className="p-2.5 rounded-ui bg-[var(--color-surface-hover)] border border-[var(--color-surface-border)] mb-4">
                <p className="text-2xs font-mono text-[var(--color-ink-muted)] break-all">{linkFor(shareInvite)}</p>
              </div>

              <div className="grid grid-cols-3 gap-2 mb-3">
                <button
                  type="button"
                  onClick={() => handleCopy(shareInvite)}
                  className="flex flex-col items-center gap-1.5 p-3 rounded-ui border border-[var(--color-surface-border)] hover:border-[var(--color-primary)]/50 hover:bg-[var(--color-primary)]/5 transition-all"
                >
                  {copied ? (
                    <Check size={16} className="text-emerald-500" aria-hidden="true" />
                  ) : (
                    <Copy size={16} className="text-[var(--color-ink-muted)]" aria-hidden="true" />
                  )}
                  <span className="text-2xs font-bold text-[var(--color-ink)]">Copy</span>
                </button>
                <button
                  type="button"
                  onClick={() => shareWhatsApp(shareInvite)}
                  className="flex flex-col items-center gap-1.5 p-3 rounded-ui border border-[var(--color-surface-border)] hover:border-emerald-500/50 hover:bg-emerald-500/5 transition-all"
                >
                  <MessageCircle size={16} className="text-emerald-500" aria-hidden="true" />
                  <span className="text-2xs font-bold text-[var(--color-ink)]">WhatsApp</span>
                </button>
                <button
                  type="button"
                  onClick={() => shareEmail(shareInvite)}
                  className="flex flex-col items-center gap-1.5 p-3 rounded-ui border border-[var(--color-surface-border)] hover:border-blue-500/50 hover:bg-blue-500/5 transition-all"
                >
                  <Mail size={16} className="text-blue-500" aria-hidden="true" />
                  <span className="text-2xs font-bold text-[var(--color-ink)]">Email</span>
                </button>
              </div>

              <p className="text-3xs text-[var(--color-ink-subtle)] text-center">
                Single-use link · expires {new Date(shareInvite.expires_at).toLocaleDateString()}
              </p>
            </div>
          </div>
        </OverlayPortal>
      )}
    </section>
  );
}
