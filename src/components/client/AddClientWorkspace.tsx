// src/components/client/AddClientWorkspace.tsx
"use client";

import { APP_MESSAGES, APP_MESSAGE_TEMPLATES } from "@/lib/app-messages";
import { useState, useRef } from "react";
import { LinkSimple as Link2, CircleNotch as Loader2, Check, Clock, QrCode, User } from "@phosphor-icons/react/ssr";
import { QRCodeSVG } from "qrcode.react";
import { clientInvitesApi, ClientInvite } from "@/lib/api/clientInvites";
import { clientsApi } from "@/lib/api/clients";
import { normalizePersonName } from "@/lib/client-name";
import { useAuth } from "@/context/auth-context";
import { useSessionDraft } from "@/hooks/useSessionDraft";
import NewClientForm from "@/components/client/NewClientForm";
import ClientInviteFields, {
  EMPTY_INVITE,
  inviteReady,
  type InviteFormValue,
} from "@/components/client/invite/ClientInviteFields";
import toast from "@/lib/notifications";
import ShareLinkButtons from "@/components/ui/ShareLinkButtons";
import { inviteLink, inviteShare } from "@/lib/clients/invite-share";
import { formatDay } from "@/lib/format-date";
import { errorToastShown } from "@/lib/api-client";
import { tidyTaxPin } from "@/lib/tax-pin";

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
  tax_pin: "",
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

interface AddClientWorkspaceProps {
  onSuccess?: () => void;
  onCancel?: () => void;
}

export default function AddClientWorkspace({ onSuccess, onCancel }: AddClientWorkspaceProps) {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<Tab>("invite");

  // ── Invite State ──
  const [inviteForm, setInviteForm] = useState<InviteFormValue>(EMPTY_INVITE);
  const [inviteLoading, setInviteLoading] = useState(false);
  const [invite, setInvite] = useState<ClientInvite | null>(null);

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
    // The last made link isn't kept: reopening starts a fresh invite (the
    // client's row on the list shares that link again).
    inviteForm,
    formData,
    pendingClientId,
    pendingArrangement,
    uploadedManualSlots,
  };
  const clientDraft = useSessionDraft(clientDraftKey, clientDraftData, (saved) => {
    setActiveTab(saved.activeTab);
    setInviteForm(saved.inviteForm ?? EMPTY_INVITE);
    setFormData(saved.formData);
    setPendingClientId(saved.pendingClientId);
    setPendingArrangement(saved.pendingArrangement);
    setUploadedManualSlots(saved.uploadedManualSlots || []);
  });

  const handleInviteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setInviteLoading(true);
    try {
      // Makes the client's row (Invited) at once; their link fills it in.
      const res = await clientInvitesApi.create({
        first_name: normalizePersonName(inviteForm.first_name),
        last_name: normalizePersonName(inviteForm.last_name),
        phone: inviteForm.phone,
        ttl_days: inviteForm.ttl_days,
      });
      setInvite(res.data);
      setInviteForm(EMPTY_INVITE);
      toast.success(APP_MESSAGES.inviteGenerated);
      window.dispatchEvent(new CustomEvent("client:invite:created"));
    } catch (error: any) {
      // Don't repeat a message the API client already showed.
      if (!errorToastShown(error)) toast.error(APP_MESSAGES.inviteGenerationFailed);
    } finally {
      setInviteLoading(false);
    }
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
          tax_pin: formData.tax_pin ? tidyTaxPin(formData.tax_pin) : undefined,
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
      setInviteForm(EMPTY_INVITE);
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
                    They show on your Clients list as Invited until they fill in the rest.
                  </p>
                </div>
              </div>

              <ClientInviteFields value={inviteForm} onChange={setInviteForm} />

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
                  disabled={inviteLoading || !inviteReady(inviteForm)}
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
                <QRCodeSVG value={inviteLink(invite)} size={140} bgColor="#ffffff" fgColor="#0f172a" level="M" />
                <p className="text-2xs font-semibold text-slate-600 flex items-center gap-1.5">
                  <QrCode size={12} aria-hidden="true" /> Walk-in client? Let them scan to onboard.
                </p>
              </div>

              <div>
                <ShareLinkButtons {...inviteShare(invite)} sms={invite.expected_phone || true} />
                <p className="text-2xs text-[var(--color-ink-subtle)] mt-2 flex items-center justify-center gap-1.5">
                  <Clock size={10} aria-hidden="true" /> Works once · expires {formatDay(invite.expires_at)}
                </p>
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
    </div>
  );
}
