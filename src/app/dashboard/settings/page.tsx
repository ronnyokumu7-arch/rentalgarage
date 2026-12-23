// src/app/dashboard/settings/page.tsx
"use client";

import { useMemo, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Buildings as Building2,
  ShieldCheck,
  Palette,
  Bell,
  CreditCard,
  CaretRight as ChevronRight,
  CaretLeft as ChevronLeft,
  PuzzlePiece as Puzzle,
  Database,
  Key,
  Globe,
  Lock,
  ChartBar as BarChart3,
  UserCheck,
  Receipt,
  Bank as Landmark,
  HardDrive,
  Pulse as Activity,
  WebhooksLogo as Webhook,
  SlidersHorizontal,
  UserGear as UserCog,
  Bank as LandmarkIcon,
  HardDrives as ServerCog,
  Shield as ShieldHalf,
  Scroll as ScrollText,
} from "@phosphor-icons/react/ssr";

import BusinessProfileSettings from "@/components/settings/BusinessProfileSettings";
import BusinessPoliciesSettings from "@/components/settings/BusinessPoliciesSettings";
import AppearanceSettings from "@/components/settings/AppearanceSettings";
import TeamRolesSettings from "@/components/settings/TeamRolesSettings";
import SecuritySettings from "@/components/settings/SecuritySettings";
import UserManagementSettings from "@/components/settings/UserManagementSettings";
import BillingSubscriptionSettings from "@/components/settings/BillingSubscriptionSettings";
import PaymentMethodsSettings from "@/components/settings/PaymentMethodsSettings";
import PremiumTabSwitcher from "@/components/ui/PremiumTabSwitcher";
import StatusBadge from "@/components/ui/StatusBadge";

/* ─── Types & config ──────────────────────────────────────────────── */

type TabId = "general" | "team" | "financials" | "system" | "advanced";

interface SettingModule {
  id: string;
  title: string;
  description: string;
  icon: any;
  theme: string;
  badge?: string;
  tab: TabId;
}

const TABS = [
  { id: "general", label: "General", icon: SlidersHorizontal },
  { id: "team", label: "Team & Access", icon: UserCog },
  { id: "financials", label: "Financials", icon: LandmarkIcon },
  { id: "system", label: "System", icon: ServerCog },
  { id: "advanced", label: "Advanced", icon: ShieldHalf },
];

const VALID_TABS = new Set<TabId>(["general", "team", "financials", "system", "advanced"]);

const SETTINGS_MODULES: SettingModule[] = [
  {
    id: "business",
    title: "Business Profile",
    description: "Manage your agency details, logo, and official contact information.",
    icon: Building2,
    theme: "blue",
    tab: "general",
  },
  {
    id: "policies",
    title: "Business Policies",
    description: "Customize contract clauses — fuel policy, liability, terms & conditions.",
    icon: ScrollText,
    theme: "emerald",
    tab: "general",
    badge: "New",
  },
  {
    id: "appearance",
    title: "Appearance",
    description: "Customize dashboard themes, regional formats, and display preferences.",
    icon: Palette,
    theme: "purple",
    tab: "general",
  },
  {
    id: "notifications",
    title: "Notifications",
    description: "Control email alerts, booking reminders, and system warnings.",
    icon: Bell,
    theme: "amber",
    tab: "general",
  },
  {
    id: "regional",
    title: "Regional Settings",
    description: "Set timezone, currency, date formats, and language preferences.",
    icon: Globe,
    theme: "emerald",
    tab: "general",
  },
  {
    id: "roles",
    title: "Team & Roles",
    description: "Configure staff access, job titles, and granular permission matrices.",
    icon: ShieldCheck,
    theme: "emerald",
    tab: "team",
  },
  {
    id: "users",
    title: "User Management",
    description: "Invite, activate, suspend, and manage team member accounts.",
    icon: UserCheck,
    theme: "blue",
    tab: "team",
  },
  {
    id: "auth",
    title: "Authentication",
    description: "Your remembered devices: browsers that sign in without a code.",
    icon: Lock,
    theme: "rose",
    tab: "team",
  },
  {
    id: "billing",
    title: "Billing & Subscription",
    description: "Manage your subscription plan, payment methods, and invoices.",
    icon: CreditCard,
    theme: "rose",
    tab: "financials",
  },
  {
    id: "invoices",
    title: "Invoice Settings",
    description: "Configure invoice templates, tax rates, and payment terms.",
    icon: Receipt,
    theme: "blue",
    tab: "financials",
    badge: "New",
  },
  {
    id: "payments",
    title: "Payment Methods",
    description: "Add and manage accepted payment methods and gateways.",
    icon: Landmark,
    theme: "emerald",
    tab: "financials",
  },
  {
    id: "integrations",
    title: "Integrations",
    description: "Connect external APIs, webhooks, and third-party services.",
    icon: Puzzle,
    theme: "slate",
    tab: "system",
  },
  {
    id: "webhooks",
    title: "Webhooks",
    description: "Manage webhook endpoints and event subscriptions.",
    icon: Webhook,
    theme: "purple",
    tab: "system",
    badge: "Beta",
  },
  {
    id: "api-keys",
    title: "API Keys",
    description: "Generate and manage API keys for external integrations.",
    icon: Key,
    theme: "amber",
    tab: "system",
  },
  {
    id: "audit",
    title: "Audit Logs",
    description: "View system activity, user actions, and security events.",
    icon: Activity,
    theme: "blue",
    tab: "system",
  },
  {
    id: "data",
    title: "Data Management",
    description: "Export, import, and manage your rental data and records.",
    icon: Database,
    theme: "blue",
    tab: "advanced",
  },
  {
    id: "backup",
    title: "Backup & Recovery",
    description: "Configure automatic backups and disaster recovery settings.",
    icon: HardDrive,
    theme: "emerald",
    tab: "advanced",
  },
  {
    id: "health",
    title: "System Health",
    description: "Monitor system performance, uptime, and resource usage.",
    icon: BarChart3,
    theme: "purple",
    tab: "advanced",
  },
];

const getThemeClasses = (theme: string) => {
  const themes: Record<string, { iconBg: string; iconText: string }> = {
    blue: { iconBg: "bg-[var(--color-primary-muted)]", iconText: "text-[var(--color-primary-text)]" },
    emerald: { iconBg: "bg-[var(--color-success-bg)]", iconText: "text-[var(--color-success-text)]" },
    purple: { iconBg: "bg-[var(--color-primary-muted)]", iconText: "text-[var(--color-primary-text)]" },
    amber: { iconBg: "bg-[var(--color-warning-bg)]", iconText: "text-[var(--color-warning-text)]" },
    rose: { iconBg: "bg-[var(--color-danger-bg)]", iconText: "text-[var(--color-danger-text)]" },
    slate: { iconBg: "bg-[var(--color-surface-hover)]", iconText: "text-[var(--color-ink-muted)]" },
  };
  return themes[theme] || themes.blue;
};

/* ─── Component ───────────────────────────────────────────────────── */

export default function SettingsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const tabFromUrl = searchParams.get("tab");
  const moduleFromUrl = searchParams.get("module");

  const initialTab: TabId = useMemo(() => {
    if (tabFromUrl && VALID_TABS.has(tabFromUrl as TabId)) return tabFromUrl as TabId;
    if (moduleFromUrl) {
      const m = SETTINGS_MODULES.find((mod) => mod.id === moduleFromUrl);
      if (m) return m.tab;
    }
    return "general";
  }, [tabFromUrl, moduleFromUrl]);

  const initialModule: SettingModule | null = useMemo(() => {
    if (!moduleFromUrl) return null;
    return SETTINGS_MODULES.find((m) => m.id === moduleFromUrl) ?? null;
  }, [moduleFromUrl]);

  const [activeTab, setActiveTab] = useState<TabId>(initialTab);
  const [activeModule, setActiveModule] = useState<SettingModule | null>(initialModule);

  useEffect(() => {
    if (tabFromUrl && VALID_TABS.has(tabFromUrl as TabId)) {
      const t = tabFromUrl as TabId;
      if (t !== activeTab) setActiveTab(t);
    } else if (moduleFromUrl) {
      const m = SETTINGS_MODULES.find((mod) => mod.id === moduleFromUrl);
      if (m && m.tab !== activeTab) setActiveTab(m.tab);
    }
    const next = moduleFromUrl ? (SETTINGS_MODULES.find((mod) => mod.id === moduleFromUrl) ?? null) : null;
    if (next?.id !== activeModule?.id) setActiveModule(next);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const handleTabChange = (tabId: string) => {
    if (!VALID_TABS.has(tabId as TabId)) return;
    const next = tabId as TabId;
    if (next === activeTab && activeModule === null) return;
    setActiveTab(next);
    setActiveModule(null);
    const params = new URLSearchParams();
    params.set("tab", next);
    router.push(`/dashboard/settings?${params.toString()}`, { scroll: false });
  };

  const handleModuleOpen = (module: SettingModule) => {
    setActiveModule(module);
    setActiveTab(module.tab);
    const params = new URLSearchParams();
    params.set("tab", module.tab);
    params.set("module", module.id);
    router.push(`/dashboard/settings?${params.toString()}`, { scroll: false });
  };

  const handleModuleClose = () => {
    setActiveModule(null);
    const params = new URLSearchParams();
    params.set("tab", activeTab);
    router.push(`/dashboard/settings?${params.toString()}`, { scroll: false });
  };

  const filteredModules = SETTINGS_MODULES.filter((m) => m.tab === activeTab);

  const currentTabInfo = {
    general: {
      title: "General Settings",
      description: "Manage your agency configuration and system preferences",
      icon: <SlidersHorizontal size={28} weight="light" className="text-[var(--color-primary)]" aria-hidden="true" />,
    },
    team: {
      title: "Team & Access",
      description: "Manage staff, roles, and authentication settings",
      icon: <UserCog size={28} weight="light" className="text-[var(--color-primary)]" aria-hidden="true" />,
    },
    financials: {
      title: "Financial Settings",
      description: "Configure billing, invoices, and payment methods",
      icon: <LandmarkIcon size={28} weight="light" className="text-[var(--color-primary)]" aria-hidden="true" />,
    },
    system: {
      title: "System Settings",
      description: "Manage integrations, API keys, and webhooks",
      icon: <ServerCog size={28} weight="light" className="text-[var(--color-primary)]" aria-hidden="true" />,
    },
    advanced: {
      title: "Advanced Settings",
      description: "Data management, backups, and system health monitoring",
      icon: <ShieldHalf size={28} weight="light" className="text-[var(--color-primary)]" aria-hidden="true" />,
    },
  }[activeTab];

  return (
    <div className="space-y-6">
      {/* ─── HEADER ──────────────────────────────────────────────── */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:gap-4 min-w-0">
          {/* Mobile back — plain text + icon, no pill */}
          {activeModule && (
            <button
              onClick={handleModuleClose}
              className="lg:hidden self-start flex items-center gap-1 text-xs font-semibold text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] transition-colors mb-2"
            >
              <ChevronLeft size={14} aria-hidden="true" />
              Settings
            </button>
          )}

          {/* Desktop back — plain icon only */}
          {activeModule && (
            <button
              onClick={handleModuleClose}
              className="hidden lg:flex p-2 rounded-ui text-[var(--color-ink-muted)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-ink)] transition-colors shrink-0"
              title="Back to Settings Hub"
            >
              <ChevronLeft size={18} aria-hidden="true" />
            </button>
          )}

          <div className="min-w-0">
            <div className="flex items-center gap-3">
              <span className="hidden sm:inline-flex">{!activeModule && currentTabInfo.icon}</span>
              <h1 className="text-xl sm:text-2xl font-bold text-[var(--color-ink)] tracking-tight truncate">
                {activeModule ? activeModule.title : currentTabInfo.title}
              </h1>
            </div>
            <p className="text-sm sm:text-base leading-relaxed text-[var(--color-ink-muted)] mt-1">
              {activeModule ? activeModule.description : currentTabInfo.description}
            </p>
          </div>
        </div>

        {!activeModule && (
          <div className="hidden lg:block">
            <PremiumTabSwitcher tabs={TABS} activeTab={activeTab} onTabChange={handleTabChange} />
          </div>
        )}
      </div>

      {/* ─── MAIN CONTENT ────────────────────────────────────────── */}
      {!activeModule ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 animate-in fade-in duration-300">
          {filteredModules.map((module) => {
            const Icon = module.icon;
            const theme = getThemeClasses(module.theme);
            return (
              <div
                key={module.id}
                onClick={() => handleModuleOpen(module)}
                className="group relative flex items-center gap-4 p-5 rounded-ui border border-[var(--color-surface-border)] bg-[var(--color-surface)] shadow-[var(--shadow-card)] hover:border-[var(--color-primary)]/50 hover:shadow-[var(--shadow-lg)] transition-all duration-200 cursor-pointer"
              >
                <div
                  className={`w-12 h-12 rounded-ui flex items-center justify-center flex-shrink-0 ${theme.iconBg} ${theme.iconText} group-hover:scale-105 transition-transform duration-200`}
                >
                  <Icon size={22} weight="light" aria-hidden="true" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-semibold text-[var(--color-ink)] truncate">{module.title}</h3>
                    {module.badge && <StatusBadge label={module.badge} tone="brand" size="sm" dot={false} />}
                  </div>
                  <p className="text-sm text-[var(--color-ink-muted)] mt-0.5 line-clamp-2">{module.description}</p>
                </div>
                <ChevronRight
                  size={18}
                  className="text-[var(--color-ink-subtle)] group-hover:text-[var(--color-primary)] group-hover:translate-x-1 transition-all duration-200 flex-shrink-0"
                  aria-hidden="true"
                />
              </div>
            );
          })}
        </div>
      ) : (
        <div className="animate-in slide-in-from-right-4 fade-in duration-300">
          {activeModule.id === "business" ? (
            <BusinessProfileSettings />
          ) : activeModule.id === "policies" ? (
            <BusinessPoliciesSettings />
          ) : activeModule.id === "appearance" ? (
            <AppearanceSettings />
          ) : activeModule.id === "roles" ? (
            <TeamRolesSettings />
          ) : activeModule.id === "auth" ? (
            <SecuritySettings />
          ) : activeModule.id === "users" ? (
            <UserManagementSettings />
          ) : activeModule.id === "billing" ? (
            <BillingSubscriptionSettings />
          ) : activeModule.id === "payments" ? (
            <PaymentMethodsSettings />
          ) : (
            <div className="bg-[var(--color-surface)] border border-[var(--color-surface-border)] rounded-ui shadow-[var(--shadow-card)] p-8 min-h-[400px] flex flex-col items-center justify-center text-center">
              <div
                className={`w-16 h-16 rounded-ui ${getThemeClasses(activeModule.theme).iconBg} flex items-center justify-center mb-4`}
              >
                <activeModule.icon
                  size={32}
                  className={getThemeClasses(activeModule.theme).iconText}
                  aria-hidden="true"
                />
              </div>
              <h3 className="text-lg font-bold text-[var(--color-ink)] mb-2">{activeModule.title} Workspace</h3>
              <p className="text-sm text-[var(--color-ink-muted)] max-w-md mb-6">
                This module is currently under construction. Check back soon for updates!
              </p>
              <button
                onClick={handleModuleClose}
                className="flex items-center gap-2 px-4 py-2 rounded-ui text-xs font-bold text-[var(--color-primary)] bg-[var(--color-primary)]/5 hover:bg-[var(--color-primary)]/10 border border-[var(--color-primary)]/20 transition-all active:scale-95"
              >
                <ChevronLeft size={14} aria-hidden="true" /> Back to Settings Hub
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
