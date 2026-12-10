"use client";

import { APP_MESSAGES } from "@/lib/app-messages";
import { useState, useEffect } from "react";
import { LinkSimple as Link2, CircleNotch as Loader2, Check, Copy, Chat as MessageSquare, Phone, UserPlus } from "@phosphor-icons/react/ssr";
import apiClient from "@/lib/api-client";
import { getApiErrorMessage } from "@/lib/api-error";
import toast from "@/lib/notifications";
import Modal from "@/components/ui/Modal";

interface InviteInvestorModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function InviteInvestorModal({ isOpen, onClose }: InviteInvestorModalProps) {
  const [formData, setFormData] = useState({ full_name: "", email: "", phone_number: "" });
  const [loading, setLoading] = useState(false);
  const [inviteLink, setInviteLink] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Reset form when modal opens/closes
  useEffect(() => {
    if (!isOpen) {
      setFormData({ full_name: "", email: "", phone_number: "" });
      setInviteLink(null);
      setCopied(false);
      setLoading(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const res = await apiClient.post("/investors/invite", {
        full_name: formData.full_name,
        email: formData.email,
        phone_number: formData.phone_number.trim() || undefined,
      });

      setInviteLink(res.data.invite_link);
      toast.success(APP_MESSAGES.toastInvestorInviteCreatedSuccessfully);
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, APP_MESSAGES.toastFailedToSendInvite));
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    if (!inviteLink) return;
    navigator.clipboard.writeText(inviteLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const shareMessage = `You've been invited to join as a Host Investor! Complete your secure account setup here: ${inviteLink}`;

  const handleWhatsApp = () => {
    window.open(`https://wa.me/?text=${encodeURIComponent(shareMessage)}`, "_blank");
  };

  const handleSMS = () => {
    window.open(`sms:${formData.phone_number}?body=${encodeURIComponent(shareMessage)}`, "_blank");
  };

  return (
    <Modal
      open={isOpen}
      onClose={onClose}
      size="md"
      ariaLabel={inviteLink ? "Invite Link Ready" : "Invite Investor"}
      bodyClassName="p-5 sm:p-6"
      header={
        <div className="flex min-w-0 items-center gap-3">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${inviteLink ? "bg-emerald-500/10 text-emerald-500" : "bg-emerald-500/10 text-emerald-500"}`}>
            {inviteLink ? <Check size={20} aria-hidden="true" /> : <UserPlus size={20} aria-hidden="true" />}
          </div>
          <div className="min-w-0">
            <h3 className="text-lg font-bold text-[var(--color-ink)]">{inviteLink ? "Invite Link Ready!" : "Invite Investor"}</h3>
            <p className="text-xs text-[var(--color-ink-muted)]">
              {inviteLink
                ? "Share this secure link with the investor."
                : "They'll complete their profile, payout details, and set a password via a secure link."}
            </p>
          </div>
        </div>
      }
    >
        {!inviteLink ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[var(--color-ink-muted)] mb-1">
                  Full Name <span className="text-[var(--color-danger)]">*</span>
                </label>
                <input 
                  type="text"
                  required 
                  className="w-full px-3 py-2.5 rounded-xl bg-[var(--color-surface-hover)] border border-[var(--color-surface-border)] text-sm text-[var(--color-ink)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/20 transition-all"
                  value={formData.full_name} 
                  onChange={e => setFormData({...formData, full_name: e.target.value})}
                  placeholder="e.g. John Doe"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--color-ink-muted)] mb-1">
                  Email Address <span className="text-[var(--color-danger)]">*</span>
                </label>
                <input 
                  type="email"
                  required 
                  className="w-full px-3 py-2.5 rounded-xl bg-[var(--color-surface-hover)] border border-[var(--color-surface-border)] text-sm text-[var(--color-ink)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/20 transition-all"
                  value={formData.email} 
                  onChange={e => setFormData({...formData, email: e.target.value})}
                  placeholder="investor@example.com"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--color-ink-muted)] mb-1">
                  Phone Number (Optional)
                </label>
                <input 
                  type="tel"
                  className="w-full px-3 py-2.5 rounded-xl bg-[var(--color-surface-hover)] border border-[var(--color-surface-border)] text-sm text-[var(--color-ink)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/20 transition-all"
                  value={formData.phone_number} 
                  onChange={e => setFormData({...formData, phone_number: e.target.value})}
                  placeholder="+254 7..."
                />
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button 
                type="button" 
                onClick={onClose} 
                className="flex-1 px-4 py-2.5 rounded-xl text-sm font-bold text-[var(--color-ink)] bg-[var(--color-surface-hover)] hover:bg-[var(--color-surface-hover)]/80 transition-all"
              >
                Cancel
              </button>
              <button 
                type="submit" 
                disabled={loading || !formData.full_name.trim() || !formData.email.trim()} 
                className="flex-1 px-4 py-2.5 rounded-xl text-sm font-bold text-white bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <Link2 size={16} aria-hidden="true" />}
                {loading ? "Generating..." : "Send Invite"}
              </button>
            </div>
          </form>
        ) : (
          <div className="space-y-4 text-center">
            <p className="text-sm text-[var(--color-ink-muted)]">
              Share this link with <span className="font-bold text-[var(--color-ink)]">{formData.full_name}</span>. 
              The link expires in 48 hours.
            </p>
            
            <div className="flex items-center gap-2 p-3 rounded-xl bg-[var(--color-surface-hover)] border border-[var(--color-surface-border)]">
              <code className="flex-1 text-xs text-[var(--color-ink)] truncate text-left">{inviteLink}</code>
              <button 
                onClick={handleCopy} 
                className="p-2 rounded-lg bg-[var(--color-primary)] text-white hover:bg-[var(--color-primary-hover)] transition-all active:scale-95" 
                title="Copy to clipboard"
              >
                {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button 
                onClick={handleWhatsApp}
                className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-bold text-[var(--color-ink)] bg-[var(--color-surface-hover)] hover:bg-[var(--color-surface-hover)]/80 transition-all"
              >
                <MessageSquare size={14} aria-hidden="true" />
                WhatsApp
              </button>
              <button 
                onClick={handleSMS}
                disabled={!formData.phone_number}
                className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-bold text-[var(--color-ink)] bg-[var(--color-surface-hover)] hover:bg-[var(--color-surface-hover)]/80 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Phone size={14} aria-hidden="true" />
                SMS
              </button>
            </div>

            <button 
              onClick={onClose} 
              className="w-full px-4 py-2.5 rounded-xl text-sm font-bold text-[var(--color-ink)] bg-[var(--color-surface-hover)] hover:bg-[var(--color-surface-hover)]/80 transition-all mt-2"
            >
              Done
            </button>
          </div>
        )}
    </Modal>
  );
}
