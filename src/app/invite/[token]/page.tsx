"use client";

import { APP_MESSAGES } from "@/lib/app-messages";
import { useState, useEffect } from "react";
import { useParams, useSearchParams } from "next/navigation";
import {
  CheckCircle as CheckCircle2,
  WarningCircle as AlertCircle,
  CircleNotch as Loader2,
  Clock,
  ShieldCheck,
} from "@phosphor-icons/react/ssr";
import toast from "@/lib/notifications";
import NewClientForm from "@/components/client/NewClientForm";
import { env } from "@/lib/env";
import { getApiErrorMessageFromBody } from "@/lib/api-error";
import { normalizePersonName } from "@/lib/client-name";
import { tidyTaxPin } from "@/lib/tax-pin";
import { useSessionDraft } from "@/hooks/useSessionDraft";
import "@/app/public.css";

type PageStatus = "loading" | "ready" | "invalid" | "expired" | "submitting" | "success";

export default function PublicInvitePage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const fromPortal = searchParams.get("from") === "portal";
  const token = params.token as string;

  const [status, setStatus] = useState<PageStatus>("loading");
  const [branding, setBranding] = useState<{
    name: string;
    logo?: string;
    phone?: string;
    email?: string;
  } | null>(null);

  const [formData, setFormData] = useState<Record<string, string>>({
    first_name: "",
    last_name: "",
    email: "",
    phone: "",
    id_type: "national_id",
    id_number: "",
    tax_pin: "",
    residential_address: "",
    work_address: "",
    next_of_kin_name: "",
    next_of_kin_phone: "",
  });
  const intakeDraft = useSessionDraft(
    token && status !== "success" ? `rg:draft:public-intake:${token}` : null,
    formData,
    setFormData
  );
  const clearIntakeDraft = intakeDraft.clear;

  useEffect(() => {
    if (status === "expired" || status === "invalid") clearIntakeDraft();
  }, [status, clearIntakeDraft]);

  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [idFrontFile, setIdFrontFile] = useState<File | null>(null);
  const [dlFrontFile, setDlFrontFile] = useState<File | null>(null);

  const [driverIdFrontFile, setDriverIdFrontFile] = useState<File | null>(null);
  const [driverDlFrontFile, setDriverDlFrontFile] = useState<File | null>(null);

  useEffect(() => {
    const fetchPreview = async () => {
      try {
        const res = await fetch(`${env.NEXT_PUBLIC_API_URL}/clients/invite/${token}`);
        if (res.status === 410) {
          setStatus("expired");
          return;
        }
        if (!res.ok) {
          setStatus("invalid");
          return;
        }

        const data = await res.json();
        setBranding({
          name: data.tenant_name,
          logo: data.tenant_logo_url,
          phone: data.tenant_phone,
          email: data.tenant_email,
        });
        // Start with the name and phone the agency typed (anything already typed here wins).
        setFormData((prev) => ({
          ...prev,
          first_name: prev.first_name || data.first_name || "",
          last_name: prev.last_name || data.last_name || "",
          phone: prev.phone || data.phone || "",
        }));
        setStatus("ready");
      } catch (err) {
        console.error("Failed to fetch invite preview:", err);
        setStatus("invalid");
      }
    };

    if (token) fetchPreview();
  }, [token]);

  const updateField = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    setStatus("submitting");

    try {
      const payload = {
        first_name: normalizePersonName(formData.first_name || ""),
        last_name: normalizePersonName(formData.last_name || ""),
        phone: formData.phone?.trim() || "",
        id_type: formData.id_type || "national_id",
        id_number: formData.id_number?.trim().toUpperCase() || "",

        email: formData.email?.trim() || undefined,
        tax_pin: formData.tax_pin ? tidyTaxPin(formData.tax_pin) || undefined : undefined,
        residential_address: formData.residential_address?.trim() || undefined,
        work_address: formData.work_address?.trim() || undefined,
        next_of_kin_name: formData.next_of_kin_name?.trim() || undefined,
        next_of_kin_phone: formData.next_of_kin_phone?.trim() || undefined,
      };

      if (idFrontFile) {
        const formData = new FormData();
        formData.append("file", idFrontFile);
        const uploadResponse = await fetch(`${env.NEXT_PUBLIC_API_URL}/clients/invite/${token}/upload?field=id_front`, {
          method: "POST",
          body: formData,
        });
        if (!uploadResponse.ok) {
          const errorData = await uploadResponse.json().catch(() => null);
          toast.error(
            getApiErrorMessageFromBody(errorData, APP_MESSAGES.toastWeCouldNotUploadYourIdImagePleaseTryAgain)
          );
          setStatus("ready");
          return;
        }
      }

      const res = await fetch(`${env.NEXT_PUBLIC_API_URL}/clients/invite/${token}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.status === 201) {
        intakeDraft.clear();
        setStatus("success");
        return;
      }

      if (res.status === 410) {
        setStatus("expired");
        const errorData = await res.json();
        toast.error(getApiErrorMessageFromBody(errorData, APP_MESSAGES.toastThisInviteLinkIsNoLongerValid));
        return;
      }

      if (res.status === 409) {
        const errorData = await res.json();
        toast.error(getApiErrorMessageFromBody(errorData, APP_MESSAGES.toastTheseDetailsAreAlreadyRegistered));
        setStatus("ready");
        return;
      }

      if (res.status === 422) {
        const errorData = await res.json();
        console.error("422 Validation Error:", errorData);
        toast.error(getApiErrorMessageFromBody(errorData, APP_MESSAGES.toastPleaseCheckYourInputAndTryAgain));
        setStatus("ready");
        return;
      }

      // Any other answer (too many attempts, server error): show the server's
      // own message when it sent one. The form and its draft stay in place.
      const errorData = await res.json().catch(() => null);
      toast.error(getApiErrorMessageFromBody(errorData, APP_MESSAGES.toastFailedToSubmitApplication));
      setStatus("ready");
    } catch (err) {
      console.error("Submission error:", err);
      toast.error(APP_MESSAGES.toastFailedToSubmitApplication);
      setStatus("ready");
    }
  };

  // --- UI STATES ---
  if (status === "loading") {
    return (
      <div className="public-root min-h-screen flex items-center justify-center p-4">
        <div className="flex flex-col items-center gap-4 text-center">
          <Loader2 className="h-10 w-10 animate-spin text-[var(--color-primary)]" aria-hidden="true" />
          <p className="font-medium text-sm" style={{ color: "#57534E" }}>
            Verifying your invite link...
          </p>
        </div>
      </div>
    );
  }

  if (status === "invalid") {
    return (
      <div className="public-root min-h-screen flex items-center justify-center p-4 sm:p-6">
        <div className="max-w-md w-full rounded-ui p-8 text-center bg-white shadow-lg border border-stone-200">
          <div className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 bg-red-100">
            <AlertCircle className="h-8 w-8 text-red-700" aria-hidden="true" />
          </div>
          <h1 className="text-xl font-bold mb-2 text-stone-900">Invalid Invite Link</h1>
          <p className="text-sm text-stone-600">
            This link is invalid or broken. Please contact the agency for a new link.
          </p>
        </div>
      </div>
    );
  }

  if (status === "expired") {
    return (
      <div className="public-root min-h-screen flex items-center justify-center p-4 sm:p-6">
        <div className="max-w-md w-full rounded-ui p-8 text-center bg-white shadow-lg border border-stone-200">
          <div className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 bg-amber-100">
            <Clock className="h-8 w-8 text-amber-700" aria-hidden="true" />
          </div>
          <h1 className="text-xl font-bold mb-2 text-stone-900">Invite Expired or Used</h1>
          <p className="text-sm text-stone-600">
            This single-use link has expired or been used. Please contact the agency.
          </p>
        </div>
      </div>
    );
  }

  if (status === "success") {
    return (
      <div className="public-root min-h-screen flex items-center justify-center p-4 sm:p-6">
        <div className="max-w-lg w-full rounded-ui p-8 text-center bg-white shadow-xl border border-stone-200">
          <div className="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-5 bg-emerald-100">
            <CheckCircle2 className="h-10 w-10 text-emerald-700" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-extrabold mb-3 text-stone-900">Application Submitted!</h1>
          <p className="text-sm leading-relaxed mb-6 text-stone-600">
            Thank you,{" "}
            <span className="font-bold text-stone-900">
              {formData.first_name} {formData.last_name}
            </span>
            . Your profile has been submitted to <span className="font-bold text-stone-900">{branding?.name}</span>.
          </p>
          <div className="rounded-ui p-4 text-left space-y-3 mb-6 bg-blue-50 border border-blue-200">
            <h3 className="text-sm font-bold flex items-center gap-2 text-blue-800">
              <ShieldCheck size={16} aria-hidden="true" /> What happens next?
            </h3>
            <ul className="text-xs space-y-2 text-blue-800">
              <li className="flex items-start gap-2">
                <span className="font-bold">1.</span> The agency will review your basic details.
              </li>
              <li className="flex items-start gap-2">
                <span className="font-bold">2.</span> You will be invited to submit required documents and details for
                verification.
              </li>
              <li className="flex items-start gap-2">
                <span className="font-bold">3.</span> Your account will be activated after verification is approved.
              </li>
            </ul>
          </div>
          <p className="text-2xs text-stone-500">
            You can safely close this window.{" "}
            {branding?.phone && (
              <>
                Questions? Call{" "}
                <a href={`tel:${branding.phone}`} className="font-bold hover:underline text-primary-text">
                  {branding.phone}
                </a>
                .
              </>
            )}
          </p>
          {fromPortal && (
            <a
              href={`/portal/${token}`}
              className="mt-5 inline-flex rounded-ui px-4 py-3 text-sm font-bold text-white bg-[var(--color-primary)]"
            >
              Return to your client portal
            </a>
          )}
        </div>
      </div>
    );
  }

  // --- READY STATE ---
  return (
    <div className="public-root min-h-screen bg-[var(--public-bg-elevated)]">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {intakeDraft.ready && (
          <p className="mb-4 rounded-ui border border-stone-200 bg-white px-3 py-2 text-xs text-stone-600">
            {intakeDraft.storageAvailable
              ? "Your form progress is saved on this device for 24 hours. If you leave, select your ID image again before submitting."
              : "Your browser could not save this form. Keep this page open and select your ID image again if needed."}
          </p>
        )}
        <NewClientForm
          loading={status === "submitting"}
          formData={formData}
          updateField={updateField}
          handleSubmit={handleSubmit}
          mode="public_intake"
          tenantBranding={branding || undefined}
          avatarFile={avatarFile}
          setAvatarFile={setAvatarFile}
          idFrontFile={idFrontFile}
          setIdFrontFile={setIdFrontFile}
          dlFrontFile={dlFrontFile}
          setDlFrontFile={setDlFrontFile}
          driverIdFrontFile={driverIdFrontFile}
          setDriverIdFrontFile={setDriverIdFrontFile}
          driverDlFrontFile={driverDlFrontFile}
          setDriverDlFrontFile={setDriverDlFrontFile}
        />
      </div>
    </div>
  );
}
