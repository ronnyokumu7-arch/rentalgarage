// src/hooks/useTenantOnboarding.ts
import { APP_MESSAGES } from "@/lib/app-messages";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "@/lib/notifications";
import { tenantsApi } from "@/lib/api/tenants";
import type { CreateTenantPayload } from "@/lib/types";
import { agencyRequestsApi, type AgencyRequest } from "@/lib/api/agencyRequests";

export interface OnboardingFormData {
  name: string;
  company_email: string;
  is_corporate: boolean;
  business_location: string;
  phone_number: string;
  kra_pin: string;
  currency: string;
  time_zone: string;
  admin_name: string;
  admin_email: string;
  admin_phone: string;
  admin_password: string;
}

const INITIAL_FORM_DATA: OnboardingFormData = {
  name: "",
  company_email: "",
  is_corporate: true,
  business_location: "",
  phone_number: "",
  kra_pin: "",
  currency: "KES",
  time_zone: "Africa/Nairobi",
  admin_name: "",
  admin_email: "",
  admin_phone: "",
  admin_password: "",
};

export const useTenantOnboarding = () => {
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState<OnboardingFormData>(INITIAL_FORM_DATA);
  // Opened from a demo request (?request=<id>): the form starts with its details,
  // and creating the agency marks that request approved.
  const [fromRequest, setFromRequest] = useState<AgencyRequest | null>(null);

  useEffect(() => {
    const id = Number(new URLSearchParams(window.location.search).get("request"));
    if (!Number.isInteger(id) || id < 1) return;
    agencyRequestsApi
      .get(id)
      .then((request) => {
        if (request.status !== "new") return;
        setFromRequest(request);
        setFormData((prev) => ({
          ...prev,
          name: request.agency_name,
          company_email: request.email,
          phone_number: request.phone,
          business_location: request.town,
          admin_name: request.contact_name,
          admin_email: request.email,
          admin_phone: request.phone,
        }));
      })
      .catch(() => toast.error("Couldn't load that demo request; fill the form in by hand."));
  }, []);

  const updateField = (field: keyof OnboardingFormData, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const validateStep = (step: number): boolean => {
    switch (step) {
      case 1:
        if (!formData.name.trim()) {
          toast.error(APP_MESSAGES.toastPleaseProvideTheLegalTenantBusinessName);
          return false;
        }
        if (!formData.company_email.trim()) {
          toast.error(APP_MESSAGES.toastPleaseProvideAnOfficialCompanyEmailAddress);
          return false;
        }
        if (!formData.phone_number.trim()) {
          toast.error(APP_MESSAGES.toastPleaseProvideAPrimaryContactPhoneNumber);
          return false;
        }
        return true;
      case 2:
        if (formData.is_corporate && !formData.kra_pin.trim()) {
          toast.error(APP_MESSAGES.toastKraPinIsRequiredForCorporateTenantRegistration);
          return false;
        }
        return true;
      case 3:
        if (!formData.admin_name.trim() || !formData.admin_email.trim()) {
          toast.error(APP_MESSAGES.toastPleaseFillInThePrimaryAdministratorDetails);
          return false;
        }
        if (!formData.admin_email.includes("@")) {
          toast.error(APP_MESSAGES.toastPleaseProvideAValidAdministratorEmailAddress);
          return false;
        }
        if (!formData.admin_password.trim() || formData.admin_password.trim().length < 8) {
          toast.error(APP_MESSAGES.toastPleaseSetATemporaryAdminPasswordMin8Characters);
          return false;
        }
        return true;
      default:
        return true;
    }
  };

  const handleNext = () => {
    if (validateStep(currentStep)) {
      setCurrentStep((prev) => Math.min(3, prev + 1));
    }
  };

  const handlePrev = () => {
    setCurrentStep((prev) => Math.max(1, prev - 1));
  };

  const handleSubmit = async () => {
    if (!validateStep(3)) return;
    setIsSubmitting(true);
    try {
      const payload: CreateTenantPayload = {
        name: formData.name.trim(),
        email: formData.company_email.trim(),
        password: formData.admin_password.trim(),

        // Admin Details
        admin_name: formData.admin_name?.trim() || undefined,
        admin_email: formData.admin_email.trim(),
        admin_phone: formData.admin_phone?.trim() || formData.phone_number?.trim() || undefined,

        // Optional Fields
        phone_number: formData.phone_number?.trim() || undefined,
        plan: "pay_as_you_go", // ✅ PAYG is now the default for all new tenants
        business_location: formData.business_location?.trim() || undefined,
        kra_pin: formData.kra_pin?.toUpperCase().trim() || undefined,

        // Defaults
        currency: formData.currency?.trim() || "KES",
        time_zone: formData.time_zone?.trim() || "Africa/Nairobi",
        is_corporate: formData.is_corporate ?? false,
        billing_cycle: "monthly", // Default (not used for PAYG, but required by backend)
      };

      const created = await tenantsApi.create(payload);
      toast.success(APP_MESSAGES.toastTenantEnvironmentProvisionedSuccessfully);
      if (fromRequest) {
        try {
          await agencyRequestsApi.review(fromRequest.id, { status: "approved", tenant_id: created.id });
        } catch {
          toast.error("The agency was created, but its demo request is still under New. Mark it there.");
        }
        router.push("/super-admin/agencies?tab=requests");
        return;
      }
      router.push("/super-admin/agencies");
    } catch (error: any) {
      const detail = error.response?.data?.detail;
      let errorMessage = "Failed to provision tenant.";

      if (typeof detail === "string") {
        errorMessage = detail;
      } else if (Array.isArray(detail)) {
        errorMessage = detail.map((err: any) => err.msg).join(", ");
      } else if (detail && typeof detail === "object") {
        errorMessage = detail.msg || JSON.stringify(detail);
      }

      toast.error(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  return {
    currentStep,
    isSubmitting,
    showPassword,
    setShowPassword,
    formData,
    fromRequest,
    updateField,
    handleNext,
    handlePrev,
    handleSubmit,
  };
};
