// src/components/client/AddClientWorkspace.tsx
"use client";

import { APP_MESSAGES, APP_MESSAGE_TEMPLATES } from "@/lib/app-messages";
import { useState, useEffect, useRef } from "react";
import {
  LinkSimple as Link2,
  CircleNotch as Loader2,
  Check,
  Copy,
  ChatCircle as MessageCircle,
  Chat as MessageSquare,
  Envelope as Mail,
  Clock,
  QrCode,
  User,
  Phone,
} from "@phosphor-icons/react/ssr";
import { QRCodeSVG } from "qrcode.react";
import { clientInvitesApi, ClientInvite } from "@/lib/api/clientInvites";
import { clientsApi } from "@/lib/api/clients";
import { normalizePersonName } from "@/lib/client-name";
import { useAuth } from "@/context/auth-context";
import { useSessionDraft } from "@/hooks/useSessionDraft";
import NewClientForm from "@/components/client/NewClientForm";
import InviteLinksModal from "@/components/client/InviteLinksModal";
import toast from "@/lib/notifications";
import { copyText } from "@/lib/utils/clipboard";
import { errorToastShown } from "@/lib/api-client";

type Tab = "invite" | "manual";

const EMPTY_CLIENT_FORM: Record<string, string> = {
  first_name: "",
  last_name: "",
  email: "",
  phone: "",
  id_type: "national_id",
  id_number: "",
  dl_number: "",
  dl_expiry: "",
  dl_issued_date: "",
  residential_address: "",
  work_address: "",
  next_of_kin_name: "",
  next_of_kin_phone: "",
  driving_arrangement: "pending",
  driver_full_name: "",
  driver_phone: "",
  driver_id_number: "",
  driver_dl_number: "",
  driver_dl_expiry: "",
  driver_dl_issued_date: "",
};

const TTL_OPTIONS: { value: number; label: string }[] = [
  { value: 1, label: "1 day" },
  { value: 7, label: "7 days" },
  { value: 14, label: "14 days" },
  { value: 30, label: "30 days" },
];

interface AddClientWorkspaceProps {
  onSuccess?: () => void;
  onCancel?: () => void;
}

export default function AddClientWorkspace({ onSuccess, onCancel }: AddClientWorkspaceProps) {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<Tab>("invite");

  // ── Invite State ──
  const [ttl, setTtl] = useState(7);
  const [expectedName, setExpectedName] = useState("");
  const [expectedPhone, setExpectedPhone] = useState("");
  const [inviteLoading, setInviteLoading] = useState(false);
  const [invite, setInvite] = useState<ClientInvite | null>(null);
  const [copied, setCopied] = useState(false);
  const [liveCount, setLiveCount] = useState<number | null>(null);
  const [invitesModalOpen, setInvitesModalOpen] = useState(false);

  // ── Manual State ──
  const [formData, setFormData] = useState<Record<string, string>>({ ...EMPTY_CLIENT_FORM });
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [idFrontFile, setIdFrontFile] = useState<File | null>(null);
  const [dlFrontFile, setDlFrontFile] = useState<File | null>(null);
  const [driverIdFrontFile, setDriverIdFrontFile] = useState<File | null>(null);
  const [driverDlFrontFile, setDriverDlFrontFile] = useState<File | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [manualLoading, setManualLoading] = useState(false);
  const [pendingClientId, setPendingClientId] = useState<number | null>(null);
  const [pendingArrangement, setPendingArrangement] = useState<string | null>(null);
  const [uploadedManualSlots, setUploadedManualSlots] = useState<string[]>([]);
  const uploadedManualFiles = useRef<Record<string, File>>({});

  const clientDraftKey = user?.id && user.tenant_id ? `rg:draft:client:${user.tenant_id}:${user.id}` : null;
  const clientDraftData = {
    activeTab,
    ttl,
    expectedName,
    expectedPhone,
    invite,
    formData,
    pendingClientId,
    pendingArrangement,
    uploadedManualSlots,
  };
  const clientDraft = useSessionDraft(clientDraftKey, clientDraftData, (saved) => {
    setActiveTab(saved.activeTab);
    setTtl(saved.ttl);
    setExpectedName(saved.expectedName);
    setExpectedPhone(saved.expectedPhone);
    setInvite(saved.invite);
    setFormData(saved.formData);
    setPendingClientId(saved.pendingClientId);
    setPendingArrangement(saved.pendingArrangement);
    setUploadedManualSlots(saved.uploadedManualSlots || []);
  });

  // ── Live count fetch ──
  const refreshLiveCount = () => {
    clientInvitesApi
      .list(100)
      .then((res) => setLiveCount(res.data.filter((i: any) => i.is_live).length))
      .catch(() => setLiveCount(null));
  };

  useEffect(() => {
    refreshLiveCount();
  }, []);

  const linkFor = (inv: ClientInvite) => `${window.location.origin}/invite/${inv.token}`;

  const handleInviteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setInviteLoading(true);
    try {
      const res = await clientInvitesApi.create(ttl, normalizePersonName(expectedName), expectedPhone);
      setInvite(res.data);
      toast.success(APP_MESSAGES.inviteGenerated);
      window.dispatchEvent(new CustomEvent("client:invite:created"));
      refreshLiveCount();
    } catch (error: any) {
      // Don't repeat a message the API client already showed.
      if (!errorToastShown(error)) toast.error(APP_MESSAGES.inviteGenerationFailed);
    } finally {
      setInviteLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!invite) return;
    await copyText(linkFor(invite));
    setCopied(true);
    toast.success(APP_MESSAGES.linkCopiedShort);
    setTimeout(() => setCopied(false), 2000);
  };

  const shareWhatsApp = () => {
    if (!invite) return;
    const text = encodeURIComponent(
      `Hi! Complete your rental onboarding here:\n${linkFor(invite)}\n(Link expires ${new Date(invite.expires_at).toLocaleDateString()})`
    );
    window.open(`https://wa.me/?text=${text}`, "_blank");
  };

  const shareSms = () => {
    if (!invite) return;
    const text = encodeURIComponent(
      `Complete your rental onboarding here: ${linkFor(invite)} (expires ${new Date(invite.expires_at).toLocaleDateString()})`
    );
    window.location.href = `sms:?body=${text}`;
  };

  const shareEmail = () => {
    if (!invite) return;
    const subject = encodeURIComponent("Your rental onboarding invitation");
    const body = encodeURIComponent(
      `Hi,\n\nComplete your onboarding here: ${linkFor(invite)}\n\nThis link is single-use and expires on ${new Date(invite.expires_at).toLocaleDateString()}.`
    );
    window.location.href = `mailto:?subject=${subject}&body=${body}`;
  };

  const updateField = (field: string, value: string) => {
    if (pendingClientId) return;
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const discardManualDraft = () => {
    if (pendingClientId) return;
    clientDraft.clear();
    setFormData({ ...EMPTY_CLIENT_FORM });
    setAvatarFile(null);
    setIdFrontFile(null);
    setDlFrontFile(null);
    setDriverIdFrontFile(null);
    setDriverDlFrontFile(null);
    setUploadedManualSlots([]);
    uploadedManualFiles.current = {};
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({});

    const arrangement = pendingClientId && pendingArrangement ? pendingArrangement : formData.driving_arrangement;
    const isSelfDrive = arrangement === "self_drive";
    const isOwnDriver = arrangement === "own_driver";

    setManualLoading(true);
    try {
      let clientId = pendingClientId;
      if (!clientId) {
        const payload: any = {
          first_name: formData.first_name,
          last_name: formData.last_name,
          email: formData.email || undefined,
          phone: formData.phone,
          id_type: formData.id_type,
          id_number: formData.id_number,
          residential_address: formData.residential_address || undefined,
          work_address: formData.work_address || undefined,
          next_of_kin_name: formData.next_of_kin_name || undefined,
          next_of_kin_phone: formData.next_of_kin_phone || undefined,
        };

        const client = await clientsApi.create(payload);
        clientId = client.id;
        setPendingClientId(clientId);
        setPendingArrangement(arrangement);
        clientDraft.saveNow({ ...clientDraftData, pendingClientId: clientId, pendingArrangement: arrangement });
      }

      const uploads: {
        slot: string;
        label: string;
        file: File | null;
        upload: (id: number, file: File) => Promise<unknown>;
      }[] = [
        { slot: "avatar", label: "Avatar", file: avatarFile, upload: clientsApi.uploadAvatar },
        { slot: "idFront", label: "Client ID Front", file: idFrontFile, upload: clientsApi.uploadIdFront },
        ...(isSelfDrive
          ? [{ slot: "dlFront", label: "Client DL Front", file: dlFrontFile, upload: clientsApi.uploadDlFront }]
          : []),
        ...(isOwnDriver
          ? [
              {
                slot: "driverIdFront",
                label: "Driver ID Front",
                file: driverIdFrontFile,
                upload: clientsApi.uploadDriverIdFront,
              },
              {
                slot: "driverDlFront",
                label: "Driver DL Front",
                file: driverDlFrontFile,
                upload: clientsApi.uploadDriverDlFront,
              },
            ]
          : []),
      ];

      const failedUploads: string[] = [];
      for (const item of uploads) {
        if (
          !item.file ||
          uploadedManualSlots.includes(item.slot) ||
          uploadedManualFiles.current[item.slot] === item.file
        )
          continue;
        try {
          await item.upload(clientId, item.file);
          uploadedManualFiles.current[item.slot] = item.file;
          const completedSlots = uploadedManualSlots.includes(item.slot)
            ? uploadedManualSlots
            : [...uploadedManualSlots, item.slot];
          setUploadedManualSlots(completedSlots);
          clientDraft.saveNow({
            ...clientDraftData,
            pendingClientId: clientId,
            pendingArrangement: arrangement,
            uploadedManualSlots: completedSlots,
          });
        } catch (uploadError: any) {
          const message = uploadError.response?.data?.message || uploadError.message || "Upload failed";
          failedUploads.push(`${item.label}: ${message}`);
        }
      }

      if (failedUploads.length > 0) {
        toast.error(APP_MESSAGE_TEMPLATES.partialClientDocumentSave(clientId, failedUploads));
        return;
      }

      setPendingClientId(null);
      setPendingArrangement(null);
      uploadedManualFiles.current = {};
      setUploadedManualSlots([]);
      clientDraft.clear();
      setFormData({ ...EMPTY_CLIENT_FORM });
      setExpectedName("");
      setExpectedPhone("");
      setInvite(null);
      setAvatarFile(null);
      setIdFrontFile(null);
      setDlFrontFile(null);
      setDriverIdFrontFile(null);
      setDriverDlFrontFile(null);
      toast.success(APP_MESSAGES.toastClientCreatedSuccessfully);
      window.dispatchEvent(new CustomEvent("client:created"));
      onSuccess?.();
    } catch (error: any) {
      if (error.response?.data?.field_errors) setFieldErrors(error.response.data.field_errors);
      // Don't repeat a message the API client already showed.
      if (!errorToastShown(error))
        toast.error(error.response?.data?.message || error.message || APP_MESSAGES.toastFailedToCreateClient);
    } finally {
      setManualLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      {clientDraft.ready &&
        activeTab === "manual" &&
        (formData.first_name || formData.last_name || formData.phone || formData.id_number || pendingClientId) && (
          <div className="flex items-center justify-between gap-3 rounded-ui bg-[var(--color-surface-hover)] px-3 py-2 text-xs text-[var(--color-ink-muted)]">
            <span>
              {pendingClientId
                ? `Client #${pendingClientId} is saved; continue uploading any remaining documents.`
                : clientDraft.storageAvailable
                  ? "Your progress is saved in this browser tab for 24 hours. Select files again if needed."
                  : "Your browser could not save this draft. Keep this page open until you finish."}
            </span>
            {!pendingClientId && (
              <button
                type="button"
                onClick={discardManualDraft}
                className="shrink-0 font-semibold text-[var(--color-danger)] hover:underline"
              >
                Discard draft
              </button>
            )}
          </div>
        )}

      {/* Centered segmented tab control */}
      <div className="flex justify-center">
        <div className="inline-flex p-1 rounded-ui bg-[var(--color-surface-hover)] border border-[var(--color-surface-border)]">
          <button
            type="button"
            onClick={() => {
              setActiveTab("invite");
              setInvite(null);
            }}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-ui text-sm font-bold transition-all ${
              activeTab === "invite"
                ? "bg-[var(--color-primary)] text-white shadow-sm"
                : "text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
            }`}
          >
            <Link2 size={15} aria-hidden="true" /> Invite Client
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("manual")}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-ui text-sm font-bold transition-all ${
              activeTab === "manual"
                ? "bg-[var(--color-primary)] text-white shadow-sm"
                : "text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
            }`}
          >
            <User size={15} aria-hidden="true" /> Manual Entry
          </button>
        </div>
      </div>

      {/* Content Area */}
      <div>
        {activeTab === "invite" ? (
          !invite ? (
            <form onSubmit={handleInviteSubmit} className="space-y-4 max-w-lg mx-auto">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-ui bg-[var(--color-primary)]/10 flex items-center justify-center text-[var(--color-primary)] shrink-0">
                  <Link2 size={20} aria-hidden="true" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[var(--color-ink)]">Generate Onboarding Link</h3>
                  <p className="text-xs text-[var(--color-ink-muted)] mt-0.5">
                    The client will submit their details for review.
                  </p>
                </div>
              </div>

              {liveCount !== null && liveCount > 0 && (
                <button
                  type="button"
                  onClick={() => setInvitesModalOpen(true)}
                  className="w-full p-3 rounded-ui bg-blue-500/10 border border-blue-500/20 flex items-center gap-2 text-left hover:bg-blue-500/15 transition-colors active:scale-[0.99]"
                >
                  <Clock size={14} className="text-blue-600 dark:text-blue-400 shrink-0" aria-hidden="true" />
                  <p className="flex-1 text-xs font-medium text-blue-700 dark:text-blue-300">
                    You have {liveCount} live invite {liveCount === 1 ? "link" : "links"}.
                  </p>
                  <span className="text-2xs font-bold uppercase tracking-wider text-blue-700/70 dark:text-blue-300/70 shrink-0">
                    View →
                  </span>
                </button>
              )}

              {/* Optional — who is being invited — no outer box */}
              <div className="space-y-2">
                <p className="text-2xs font-bold uppercase tracking-wider text-[var(--color-ink-muted)]">
                  Who are you inviting? <span className="text-3xs font-normal normal-case">(optional)</span>
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="relative">
                    <User
                      size={14}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-ink-subtle)] pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      type="text"
                      value={expectedName}
                      onChange={(e) => setExpectedName(e.target.value)}
                      placeholder="Client name"
                      maxLength={255}
                      className="w-full pl-9 pr-3 py-2.5 rounded-ui bg-[var(--color-surface)] border border-[var(--color-surface-border)] text-sm text-[var(--color-ink)] placeholder-[var(--color-ink-subtle)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/20 focus:border-[var(--color-primary)] transition-all"
                    />
                  </div>
                  <div className="relative">
                    <Phone
                      size={14}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-ink-subtle)] pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      type="tel"
                      value={expectedPhone}
                      onChange={(e) => setExpectedPhone(e.target.value)}
                      placeholder="Phone number"
                      maxLength={50}
                      className="w-full pl-9 pr-3 py-2.5 rounded-ui bg-[var(--color-surface)] border border-[var(--color-surface-border)] text-sm text-[var(--color-ink)] placeholder-[var(--color-ink-subtle)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/20 focus:border-[var(--color-primary)] transition-all"
                    />
                  </div>
                </div>
              </div>

              {/* Link validity — pills */}
              <div className="space-y-2">
                <p className="text-2xs font-bold uppercase tracking-wider text-[var(--color-ink-muted)]">
                  Link Validity
                </p>
                <div className="flex flex-wrap gap-2">
                  {TTL_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setTtl(opt.value)}
                      className={`px-3 py-1.5 rounded-ui text-xs font-bold transition-all border ${
                        ttl === opt.value
                          ? "bg-[var(--color-primary)]/10 text-[var(--color-primary)] border-[var(--color-primary)]/30"
                          : "text-[var(--color-ink-muted)] border-[var(--color-surface-border)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface-hover)]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Footer — right-aligned pair */}
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={onCancel}
                  className="px-4 py-2 rounded-ui text-sm font-semibold text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface-hover)] transition-all active:scale-[0.98]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={inviteLoading}
                  className="px-5 py-2 rounded-ui text-sm font-bold text-white bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98]"
                >
                  {inviteLoading ? (
                    <>
                      <Loader2 size={16} className="animate-spin" aria-hidden="true" /> Generating...
                    </>
                  ) : (
                    <>
                      <Link2 size={16} aria-hidden="true" /> Generate Link
                    </>
                  )}
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-5 max-w-lg mx-auto">
              <div className="text-center">
                <div className="w-14 h-14 rounded-full bg-emerald-500/10 flex items-center justify-center mx-auto text-emerald-600 dark:text-emerald-400 mb-2">
                  <Check size={28} aria-hidden="true" />
                </div>
                <h3 className="text-base font-bold text-[var(--color-ink)]">Invite Link Ready</h3>
                <p className="text-xs text-[var(--color-ink-muted)] mt-1">
                  {invite.expected_name ? `For ${invite.expected_name}` : "Share this link with your client."}
                </p>
              </div>

              <div className="flex flex-col items-center gap-2 p-4 rounded-ui bg-white border border-[var(--color-surface-border)]">
                <QRCodeSVG value={linkFor(invite)} size={140} bgColor="#ffffff" fgColor="#0f172a" level="M" />
                <p className="text-2xs font-semibold text-slate-600 flex items-center gap-1.5">
                  <QrCode size={12} aria-hidden="true" /> Walk-in client? Let them scan to onboard.
                </p>
              </div>

              <div className="p-3 rounded-ui bg-[var(--color-surface-hover)] border border-[var(--color-surface-border)]">
                <code className="block text-xs text-[var(--color-ink)] break-all text-center font-mono bg-[var(--color-surface)] p-3 rounded-ui border border-[var(--color-surface-border)]">
                  {linkFor(invite)}
                </code>
                <p className="text-2xs text-[var(--color-ink-subtle)] mt-2 flex items-center justify-center gap-1.5">
                  <Clock size={10} aria-hidden="true" /> Single-use · expires{" "}
                  {new Date(invite.expires_at).toLocaleDateString()}
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <button
                  onClick={handleCopy}
                  className="flex flex-col items-center gap-1.5 p-3 rounded-ui border border-[var(--color-surface-border)] hover:border-[var(--color-primary)]/50 hover:bg-[var(--color-primary)]/5 transition-all active:scale-95"
                >
                  {copied ? (
                    <Check size={18} className="text-emerald-500" aria-hidden="true" />
                  ) : (
                    <Copy size={18} className="text-[var(--color-ink-muted)]" aria-hidden="true" />
                  )}
                  <span className="text-2xs font-bold text-[var(--color-ink)]">Copy</span>
                </button>
                <button
                  onClick={shareWhatsApp}
                  className="flex flex-col items-center gap-1.5 p-3 rounded-ui border border-[var(--color-surface-border)] hover:border-emerald-500/50 hover:bg-emerald-500/5 transition-all active:scale-95"
                >
                  <MessageCircle size={18} className="text-emerald-500" aria-hidden="true" />
                  <span className="text-2xs font-bold text-[var(--color-ink)]">WhatsApp</span>
                </button>
                <button
                  onClick={shareSms}
                  className="flex flex-col items-center gap-1.5 p-3 rounded-ui border border-[var(--color-surface-border)] hover:border-amber-500/50 hover:bg-amber-500/5 transition-all active:scale-95"
                >
                  <MessageSquare size={18} className="text-amber-500" aria-hidden="true" />
                  <span className="text-2xs font-bold text-[var(--color-ink)]">SMS</span>
                </button>
                <button
                  onClick={shareEmail}
                  className="flex flex-col items-center gap-1.5 p-3 rounded-ui border border-[var(--color-surface-border)] hover:border-blue-500/50 hover:bg-blue-500/5 transition-all active:scale-95"
                >
                  <Mail size={18} className="text-blue-500" aria-hidden="true" />
                  <span className="text-2xs font-bold text-[var(--color-ink)]">Email</span>
                </button>
              </div>

              <button
                onClick={() => setInvite(null)}
                className="w-full px-4 py-2 text-sm font-semibold text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface-hover)] rounded-ui transition-all"
              >
                Generate Another Link
              </button>
            </div>
          )
        ) : (
          <>
            {pendingClientId && (
              <div
                role="alert"
                className="mb-4 rounded-ui border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-[var(--color-ink)]"
              >
                Client #{pendingClientId} has been created. Some documents still need to be uploaded; submit again to
                retry those uploads without creating another client.
              </div>
            )}
            <NewClientForm
              mode="create"
              loading={manualLoading}
              formData={formData}
              avatarFile={avatarFile}
              setAvatarFile={(file) => {
                setAvatarFile(file);
                setUploadedManualSlots((slots) => slots.filter((slot) => slot !== "avatar"));
              }}
              idFrontFile={idFrontFile}
              setIdFrontFile={(file) => {
                setIdFrontFile(file);
                setUploadedManualSlots((slots) => slots.filter((slot) => slot !== "idFront"));
              }}
              dlFrontFile={dlFrontFile}
              setDlFrontFile={(file) => {
                setDlFrontFile(file);
                setUploadedManualSlots((slots) => slots.filter((slot) => slot !== "dlFront"));
              }}
              driverIdFrontFile={driverIdFrontFile}
              setDriverIdFrontFile={(file) => {
                setDriverIdFrontFile(file);
                setUploadedManualSlots((slots) => slots.filter((slot) => slot !== "driverIdFront"));
              }}
              driverDlFrontFile={driverDlFrontFile}
              setDriverDlFrontFile={(file) => {
                setDriverDlFrontFile(file);
                setUploadedManualSlots((slots) => slots.filter((slot) => slot !== "driverDlFront"));
              }}
              updateField={updateField}
              handleSubmit={handleManualSubmit}
              fieldErrors={fieldErrors}
            />
          </>
        )}
      </div>

      {/* ✅ Live Invite Links modal */}
      <InviteLinksModal
        isOpen={invitesModalOpen}
        onClose={() => {
          setInvitesModalOpen(false);
          refreshLiveCount();
        }}
      />
    </div>
  );
}
