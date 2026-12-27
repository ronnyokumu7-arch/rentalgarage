"use client";

import { useId, useRef, useState, useEffect } from "react";
import {
  Buildings as Building2,
  Upload,
  Globe,
  Envelope as Mail,
  Phone,
  MapPin,
  Hash,
  Shield,
  FileText,
  User,
  FloppyDisk as Save,
  CircleNotch as Loader2,
  CheckCircle as CheckCircle2,
  PencilSimple as Pencil,
  X,
  WarningCircle as AlertCircle,
  Eraser,
  Image as ImageIcon,
} from "@phosphor-icons/react/ssr";
import { useBusinessSettings } from "@/hooks/settings/useBusinessSettings";
import PhoneNumberInput from "@/components/forms/PhoneNumberInput";
import { displayPhone } from "@/lib/phone";
import { displayWebsite, websiteHref } from "@/lib/website";
import SignaturePad, { SignaturePadRef } from "@/components/public-docs/SignaturePad";
import LocationInput from "@/components/ui/LocationInput";

type SectionKey = "company" | "footer" | "signature" | "admin";

export default function BusinessProfileSettings() {
  const [editingSection, setEditingSection] = useState<SectionKey | null>(null);
  const [sigDirty, setSigDirty] = useState(false);
  const hadInvalid = useRef(false);
  const signatureRef = useRef<SignaturePadRef>(null);
  const s = useBusinessSettings();

  // Leaving the signature editor always resets its dirty flag (covers cancel + save)
  useEffect(() => {
    if (editingSection !== "signature") setSigDirty(false);
  }, [editingSection]);

  const toggleSection = (section: SectionKey) => {
    if (editingSection === section) {
      s.discardChanges();
      setEditingSection(null);
    } else {
      if (editingSection) s.discardChanges();
      setEditingSection(section);
    }
  };

  const handleSaveSection = async (e: React.FormEvent) => {
    e.preventDefault();
    hadInvalid.current = false;
    const onInvalid = () => {
      hadInvalid.current = true;
    };

    if (editingSection === "admin" && s.isAdminDirty) {
      await s.handleSubmitAdmin(s.onSubmitAdmin, onInvalid)(e);
    } else if (editingSection === "company" && (s.isDirty || s.isLogoDirty)) {
      await s.handleSubmit(s.onSubmit, onInvalid)(e);
    } else if (editingSection === "footer" && s.isDirty) {
      await s.handleSubmit(s.onSubmit, onInvalid)(e);
    } else if (editingSection === "signature" && sigDirty) {
      // Pull the drawn signature (or empty if cleared) into the form, then submit.
      const sigData = signatureRef.current?.getSignature() ?? "";
      s.setValue("company_signature_path", sigData, { shouldDirty: true });
      await s.handleSubmit(s.onSubmit, onInvalid)(e);
    }

    if (!hadInvalid.current) setEditingSection(null);
  };

  const handleClearSignature = () => {
    signatureRef.current?.clear();
    setSigDirty(true); // clearing is a change too
  };

  if (s.isLoading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="w-8 h-8 animate-spin text-[var(--color-primary)]" aria-hidden="true" />
      </div>
    );
  }

  return (
    <div className="space-y-5 animate-in fade-in animate-duration-300">
      <form onSubmit={handleSaveSection}>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6">
          {/* ─── LEFT COLUMN ──────────────────────────────────────── */}
          <div className="lg:col-span-7 space-y-5 lg:space-y-6">
            {/* Company Information */}
            <Section
              icon={Building2}
              title="Company Information"
              subtitle="Public details and operational contacts"
              isEditing={editingSection === "company"}
              onEdit={() => toggleSection("company")}
              onCancel={() => toggleSection("company")}
              onSave={handleSaveSection}
              isSaving={s.isSaving}
              isDirty={s.isDirty || s.isLogoDirty}
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Field
                  label="Company Name"
                  icon={Building2}
                  editing={editingSection === "company"}
                  display={s.businessData.company_name}
                  register={s.register("company_name")}
                  error={s.errors.company_name}
                  placeholder="e.g. Nairobi Car Rentals"
                  className="md:col-span-2"
                />
                <Field
                  label="Email Address"
                  icon={Mail}
                  editing={editingSection === "company"}
                  type="email"
                  display={s.businessData.email}
                  register={s.register("email")}
                  error={s.errors.email}
                  placeholder="contact@agency.com"
                />
                <PhoneSettingField
                  label="Phone Number"
                  editing={editingSection === "company"}
                  value={s.businessData.phone}
                  onChange={(value) => s.setValue("phone", value, { shouldDirty: true })}
                  error={s.errors.phone}
                />
                <Field
                  label="Website"
                  icon={Globe}
                  editing={editingSection === "company"}
                  inputMode="url"
                  link
                  display={displayWebsite(s.businessData.website)}
                  register={s.register("website")}
                  error={s.errors.website}
                  placeholder="www.website.com"
                  className="md:col-span-2"
                />
                <Field
                  label="Business Location"
                  icon={MapPin}
                  editing={editingSection === "company"}
                  display={s.businessData.business_location}
                  register={s.register("business_location")}
                  control={(inputClass) => (
                    <LocationInput
                      value={s.businessData.business_location || ""}
                      onChange={(value) => s.setValue("business_location", value, { shouldDirty: true })}
                      placeholder="e.g. Westlands, Nairobi"
                      className={`${inputClass} pr-9`}
                    />
                  )}
                  error={s.errors.business_location}
                  placeholder="e.g. Westlands, Nairobi"
                  className="md:col-span-2"
                />
                <Field
                  label="KRA PIN / Tax ID"
                  icon={Hash}
                  editing={editingSection === "company"}
                  mono
                  display={s.businessData.kra_pin}
                  register={s.register("kra_pin")}
                  error={s.errors.kra_pin}
                  placeholder="A000000000Z"
                  className="md:col-span-2"
                />
              </div>

              {/* ✅ REDESIGNED: clickable logo tile (one affordance, hover overlay) */}
              <div className="mt-5 pt-5 border-t border-[var(--color-surface-border)]/60">
                <label className="block text-xs font-bold uppercase tracking-wider text-[var(--color-ink-subtle)] mb-2.5">
                  Company Logo
                </label>
                {editingSection === "company" ? (
                  <label className="group flex items-center gap-4 cursor-pointer">
                    <div className="relative w-24 h-24 rounded-ui border-2 border-dashed border-[var(--color-surface-border)] bg-[var(--color-surface-hover)]/50 overflow-hidden shrink-0 transition-all group-hover:border-[var(--color-primary)]/60 group-hover:shadow-sm">
                      {s.logoPreview ? (
                        <img src={s.logoPreview} alt="Company Logo" className="w-full h-full object-contain p-1.5" />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center text-[var(--color-ink-subtle)]">
                          <ImageIcon size={20} weight="light" aria-hidden="true" />
                          <span className="text-3xs font-semibold mt-1">No logo</span>
                        </div>
                      )}
                      <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-[var(--color-ink)]/70 text-white opacity-0 group-hover:opacity-100 transition-opacity">
                        <Upload size={16} aria-hidden="true" />
                        <span className="text-3xs font-bold uppercase tracking-wide">Change</span>
                      </div>
                    </div>
                    <input type="file" accept="image/*" onChange={s.handleLogoChange} className="hidden" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[var(--color-ink)]">Click the logo to upload</p>
                      <p className="text-2xs text-[var(--color-ink-subtle)] mt-0.5">
                        PNG, JPG, or SVG · Max 2MB · Auto-resized
                      </p>
                    </div>
                  </label>
                ) : (
                  <div className="flex items-center gap-4">
                    <div className="w-20 h-20 rounded-ui border border-[var(--color-surface-border)] bg-[var(--color-surface-hover)]/50 flex items-center justify-center shrink-0 overflow-hidden">
                      {s.logoPreview ? (
                        <img src={s.logoPreview} alt="Company Logo" className="w-full h-full object-contain p-1.5" />
                      ) : (
                        <Building2 className="w-7 h-7 text-[var(--color-ink-subtle)]" aria-hidden="true" />
                      )}
                    </div>
                    <p className="text-xs text-[var(--color-ink-muted)]">
                      {s.logoPreview ? "Logo active and visible on invoices and contracts." : "No logo uploaded yet."}
                    </p>
                  </div>
                )}
              </div>
            </Section>

            {/* Contract Terms & Footer */}
            <Section
              icon={FileText}
              title="Contract Terms & Footer"
              subtitle="Default terms and footer text for rental agreements"
              isEditing={editingSection === "footer"}
              onEdit={() => toggleSection("footer")}
              onCancel={() => toggleSection("footer")}
              onSave={handleSaveSection}
              isSaving={s.isSaving}
              isDirty={s.isDirty}
            >
              {editingSection === "footer" ? (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[var(--color-ink-subtle)] mb-1.5">
                      Contract Terms (Markdown supported)
                    </label>
                    <textarea
                      {...s.register("contract_terms")}
                      rows={6}
                      className="w-full p-3 rounded-ui border border-[var(--color-surface-border)] bg-[var(--color-surface)] text-sm text-[var(--color-ink)] placeholder-[var(--color-ink-subtle)] focus:ring-2 focus:ring-[var(--color-primary)]/20 focus:border-[var(--color-primary)] outline-none transition-all resize-y min-h-[120px]"
                      placeholder="e.g. **1. Fuel Policy:** Return the car with the same fuel level..."
                    />
                    {s.errors.contract_terms && (
                      <p className="text-xs text-rose-500 mt-1.5 flex items-center gap-1">
                        <AlertCircle className="w-3 h-3" aria-hidden="true" /> {s.errors.contract_terms.message}
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[var(--color-ink-subtle)] mb-1.5">
                      Document Footer
                    </label>
                    <textarea
                      {...s.register("contract_footer")}
                      rows={3}
                      className="w-full p-3 rounded-ui border border-[var(--color-surface-border)] bg-[var(--color-surface)] text-sm text-[var(--color-ink)] placeholder-[var(--color-ink-subtle)] focus:ring-2 focus:ring-[var(--color-primary)]/20 focus:border-[var(--color-primary)] outline-none transition-all resize-y min-h-[80px]"
                      placeholder="e.g. Thank you for choosing us. Drive safely!"
                    />
                    {s.errors.contract_footer && (
                      <p className="text-xs text-rose-500 mt-1.5 flex items-center gap-1">
                        <AlertCircle className="w-3 h-3" aria-hidden="true" /> {s.errors.contract_footer.message}
                      </p>
                    )}
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-ink-subtle)] mb-1.5">
                      Contract Terms
                    </p>
                    <div className="p-3.5 rounded-ui bg-[var(--color-surface-hover)]/50 border border-[var(--color-surface-border)] text-sm text-[var(--color-ink-muted)] leading-relaxed whitespace-pre-wrap">
                      {s.businessData.contract_terms || (
                        <span className="italic text-[var(--color-ink-subtle)]">No contract terms configured.</span>
                      )}
                    </div>
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-ink-subtle)] mb-1.5">
                      Document Footer
                    </p>
                    <div className="p-3.5 rounded-ui bg-[var(--color-surface-hover)]/50 border border-[var(--color-surface-border)] text-sm text-[var(--color-ink-muted)] leading-relaxed whitespace-pre-wrap">
                      {s.businessData.contract_footer || (
                        <span className="italic text-[var(--color-ink-subtle)]">No footer text configured.</span>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </Section>

            {/* ✅ FIXED: Contract Signature (now actually savable) */}
            <Section
              icon={FileText}
              title="Contract Signature"
              subtitle="Default signature for the agency representative"
              isEditing={editingSection === "signature"}
              onEdit={() => toggleSection("signature")}
              onCancel={() => toggleSection("signature")}
              onSave={handleSaveSection}
              isSaving={s.isSaving}
              isDirty={sigDirty}
            >
              {editingSection === "signature" ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-bold uppercase tracking-wider text-[var(--color-ink-subtle)]">
                      Draw Signature
                    </label>
                    <button
                      type="button"
                      onClick={handleClearSignature}
                      className="flex items-center gap-1.5 text-xs font-semibold px-2 py-1 rounded-ui text-[var(--color-ink-muted)] hover:text-[var(--color-danger)] hover:bg-[var(--color-danger-bg)] transition-colors active:scale-95"
                    >
                      <Eraser size={12} aria-hidden="true" /> Clear
                    </button>
                  </div>
                  {/* onPointerDown marks the form dirty the moment the user strokes the canvas */}
                  <div
                    className="border-2 border-dashed border-[var(--color-surface-border)] rounded-ui overflow-hidden bg-white"
                    onPointerDown={() => setSigDirty(true)}
                  >
                    <SignaturePad ref={signatureRef} />
                  </div>
                  <input type="hidden" {...s.register("company_signature_path")} />
                  <p className="text-2xs text-[var(--color-ink-subtle)]">
                    This signature will appear as the "Company Representative" on all generated rental contracts.
                  </p>
                </div>
              ) : (
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-ink-subtle)] mb-1.5">
                    Agency Signature
                  </p>
                  <div className="p-4 rounded-ui bg-[var(--color-surface-hover)]/50 border border-[var(--color-surface-border)] flex flex-col items-center justify-center min-h-[110px]">
                    {s.businessData.company_signature_path ? (
                      <img
                        src={s.businessData.company_signature_path}
                        alt="Agency Signature"
                        className="max-h-[80px] max-w-full object-contain"
                      />
                    ) : (
                      <span className="text-sm italic text-[var(--color-ink-subtle)]">No signature configured.</span>
                    )}
                  </div>
                </div>
              )}
            </Section>
          </div>

          {/* ─── RIGHT COLUMN ─────────────────────────────────────── */}
          <div className="lg:col-span-5 space-y-5 lg:space-y-6">
            <Section
              icon={Shield}
              title="Administrator Account"
              subtitle="Primary admin credentials"
              isEditing={editingSection === "admin"}
              onEdit={() => toggleSection("admin")}
              onCancel={() => toggleSection("admin")}
              onSave={handleSaveSection}
              isSaving={s.isSavingAdmin}
              isDirty={s.isAdminDirty}
            >
              <div className="space-y-4">
                <Field
                  label="Full Name"
                  icon={User}
                  editing={editingSection === "admin"}
                  display={s.adminData.full_name}
                  register={s.registerAdmin("full_name")}
                  error={s.adminErrors.full_name}
                  placeholder="Full name"
                />
                <Field
                  label="Email Address"
                  icon={Mail}
                  editing={editingSection === "admin"}
                  type="email"
                  display={s.adminData.email}
                  register={s.registerAdmin("email")}
                  error={s.adminErrors.email}
                  placeholder="admin@agency.com"
                />
                <PhoneSettingField
                  label="Phone Number"
                  editing={editingSection === "admin"}
                  value={s.adminData.phone_number}
                  onChange={(value) => s.setAdminValue("phone_number", value, { shouldDirty: true })}
                  error={s.adminErrors.phone_number}
                />
              </div>
              {s.adminUser && editingSection !== "admin" && (
                <div className="pt-3 mt-3 border-t border-[var(--color-surface-border)]/60 flex items-center justify-between text-xs">
                  <span className="text-[var(--color-ink-subtle)]">Tenant ID</span>
                  <span className="font-mono font-semibold text-[var(--color-ink)]">#{s.adminUser.id}</span>
                </div>
              )}
            </Section>
          </div>
        </div>
      </form>
    </div>
  );
}

/* ─── Section wrapper with inline edit controls ───────────────────── */
function Section({
  icon: Icon,
  title,
  subtitle,
  isEditing,
  onEdit,
  onCancel,
  isSaving,
  isDirty,
  children,
}: {
  icon: React.ElementType;
  title: string;
  subtitle: string;
  isEditing: boolean;
  onEdit: () => void;
  onCancel: () => void;
  onSave: (e: React.FormEvent) => void;
  isSaving: boolean;
  isDirty: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-[var(--color-surface)] border border-[var(--color-surface-border)] rounded-ui shadow-sm overflow-hidden">
      <div className="flex items-center gap-3 px-4 sm:px-5 py-3.5 border-b border-[var(--color-surface-border)] bg-[var(--color-surface-hover)]/30">
        <div className="w-9 h-9 rounded-ui bg-[var(--color-primary)]/10 text-[var(--color-primary)] flex items-center justify-center shrink-0">
          <Icon className="w-4 h-4" aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-bold text-[var(--color-ink)] truncate">{title}</h3>
          <p className="text-xs text-[var(--color-ink-muted)] truncate">{subtitle}</p>
        </div>
        {!isEditing && (
          <button
            type="button"
            onClick={onEdit}
            className="p-2 rounded-ui text-[var(--color-ink-muted)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-primary)] transition-colors active:scale-95 shrink-0"
            aria-label={`Edit ${title}`}
          >
            <Pencil className="w-4 h-4" aria-hidden="true" />
          </button>
        )}
      </div>
      <div className="p-4 sm:p-5">{children}</div>
      {isEditing && (
        <div className="flex items-center justify-end gap-2 px-4 sm:px-5 py-3 border-t border-[var(--color-surface-border)] bg-[var(--color-surface-hover)]/50">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-ui text-xs font-bold text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface-hover)] transition-all active:scale-95"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" /> Cancel
          </button>
          <button
            type="submit"
            disabled={!isDirty || isSaving}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-ui text-xs font-bold text-white bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] disabled:opacity-50 disabled:cursor-not-allowed transition-all active:scale-95 shadow-sm"
          >
            {isSaving ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" /> Saving
              </>
            ) : isDirty ? (
              <>
                <Save className="w-3.5 h-3.5" aria-hidden="true" /> Save
              </>
            ) : (
              <>
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" /> Saved
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}

/* ─── Phone field: flag + code + number when editing ──────────────── */
function PhoneSettingField({
  label,
  editing,
  value,
  onChange,
  error,
}: {
  label: string;
  editing: boolean;
  value: string;
  onChange: (value: string) => void;
  error?: { message?: string };
}) {
  const id = useId();
  return (
    <div>
      <label
        htmlFor={id}
        className="block text-xs font-bold uppercase tracking-wider text-[var(--color-ink-subtle)] mb-1.5"
      >
        {label}
      </label>
      {editing ? (
        <>
          <PhoneNumberInput id={id} value={value} onChange={onChange} error={Boolean(error)} className="min-h-11" />
          {error && (
            <p className="text-xs text-rose-500 mt-1.5 flex items-center gap-1">
              <AlertCircle className="w-3 h-3" aria-hidden="true" /> {error.message}
            </p>
          )}
        </>
      ) : (
        <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-ui bg-[var(--color-surface-hover)]/50 border border-[var(--color-surface-border)] min-h-[44px]">
          <Phone className="w-4 h-4 text-[var(--color-ink-subtle)] shrink-0" aria-hidden="true" />
          {value ? (
            <span className="text-sm text-[var(--color-ink)] truncate">{displayPhone(value)}</span>
          ) : (
            <span className="text-sm italic text-[var(--color-ink-subtle)]">Not set</span>
          )}
        </div>
      )}
    </div>
  );
}

/* ─── Field component ─────────────────────────────────────────────── */
function Field({
  label,
  icon: Icon,
  editing,
  display,
  register,
  error,
  type = "text",
  inputMode,
  placeholder = "",
  mono = false,
  link = false,
  className = "",
  control,
}: {
  label: string;
  icon: React.ElementType;
  editing: boolean;
  display: string;
  register: any;
  error?: any;
  type?: string;
  inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"];
  placeholder?: string;
  mono?: boolean;
  link?: boolean;
  className?: string;
  /** Replaces the plain text box while editing (e.g. a place search box). */
  control?: (inputClass: string) => React.ReactNode;
}) {
  const inputClass =
    "w-full h-11 pl-10 pr-3.5 rounded-ui border border-[var(--color-surface-border)] bg-[var(--color-surface)] text-sm text-[var(--color-ink)] placeholder-[var(--color-ink-subtle)] focus:ring-2 focus:ring-[var(--color-primary)]/20 focus:border-[var(--color-primary)] outline-none transition-all";
  return (
    <div className={className}>
      <label className="block text-xs font-bold uppercase tracking-wider text-[var(--color-ink-subtle)] mb-1.5">
        {label}
      </label>
      {editing ? (
        <>
          <div className="relative">
            <Icon
              className="pointer-events-none absolute left-3.5 top-1/2 z-10 -translate-y-1/2 w-4 h-4 text-[var(--color-ink-subtle)]"
              aria-hidden="true"
            />
            {control ? (
              control(inputClass)
            ) : (
              <input type={type} inputMode={inputMode} placeholder={placeholder} className={inputClass} {...register} />
            )}
          </div>
          {error && (
            <p className="text-xs text-rose-500 mt-1.5 flex items-center gap-1">
              <AlertCircle className="w-3 h-3" aria-hidden="true" /> {error.message}
            </p>
          )}
        </>
      ) : (
        <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-ui bg-[var(--color-surface-hover)]/50 border border-[var(--color-surface-border)] min-h-[44px]">
          <Icon className="w-4 h-4 text-[var(--color-ink-subtle)] shrink-0" aria-hidden="true" />
          {display ? (
            link ? (
              <a
                href={websiteHref(display)}
                target="_blank"
                rel="noreferrer"
                className="text-sm text-[var(--color-primary)] font-medium hover:underline truncate"
              >
                {display}
              </a>
            ) : (
              <span className={`text-sm text-[var(--color-ink)] truncate ${mono ? "font-mono text-xs" : ""}`}>
                {display}
              </span>
            )
          ) : (
            <span className="text-sm italic text-[var(--color-ink-subtle)]">Not set</span>
          )}
        </div>
      )}
    </div>
  );
}
