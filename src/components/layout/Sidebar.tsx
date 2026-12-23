// src/components/layout/Sidebar.tsx
"use client";

import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import OverlayBackdrop from "@/components/ui/OverlayBackdrop";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  CaretRight as ChevronRight,
  SignOut as LogOut,
  Gear as Settings,
  X,
  Sparkle as Sparkles,
  Shield,
  SquaresFour as LayoutDashboard,
  Users,
  Car,
  Calendar,
  FileText,
  Question as HelpCircle,
  ChartBar as BarChart3,
} from "@phosphor-icons/react/ssr";
import type { Icon } from "@phosphor-icons/react";
import { useAuth } from "@/context/auth-context";
import SecureImage from "@/components/ui/SecureImage";
import type { NavItem } from "@/lib/nav-config";
import { getProfilePathForRole } from "@/lib/auth-routing";

interface SidebarProps {
  navItems: NavItem[];
  isMobile?: boolean;
  onClose?: () => void;
}

// ── Icon mapping ──────────────────────────
const iconMap: Record<string, Icon> = {
  dashboard: LayoutDashboard,
  users: Users,
  clients: Users,
  vehicles: Car,
  bookings: Calendar,
  calendar: Calendar,
  invoices: FileText,
  settings: Settings,
  help: HelpCircle,
  analytics: BarChart3,
  shield: Shield,
};

// Desktop rail: icons only, VS Code style. Hover lights the icon up on a soft
// background; the current page keeps that background, in the brand colour.
const RAIL_ICON = 26;
const railButton = (on: boolean) =>
  `relative flex items-center justify-center w-10 h-10 mx-auto rounded-ui outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-primary/40 ${
    on ? "bg-surface-hover text-primary" : "text-ink-muted hover:bg-surface-hover hover:text-ink"
  }`;

function getIcon(iconName?: string): Icon | null {
  if (!iconName) return null;
  return iconMap[iconName] || null;
}

export default function Sidebar({ navItems, isMobile = false, onClose }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, tenant, logout } = useAuth();
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  const [flyoutPos, setFlyoutPos] = useState<number>(0);
  const [hoveredItem, setHoveredItem] = useState<{ label: string; top: number } | null>(null);
  const [mounted, setMounted] = useState(false);

  const sidebarRef = useRef<HTMLDivElement>(null);
  const flyoutRef = useRef<HTMLDivElement>(null);
  const buttonRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    function handle(e: MouseEvent) {
      const target = e.target as Node;
      const isInsideSidebar = sidebarRef.current?.contains(target);
      const isInsideFlyout = flyoutRef.current?.contains(target);

      if (!isInsideSidebar && !isInsideFlyout) {
        setOpenGroup(null);
      }
    }
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, []);

  useEffect(() => {
    setOpenGroup(null);
    setHoveredItem(null);
  }, [pathname]);

  const isActive = (href?: string, children?: { href: string }[]) => {
    if (children && children.length > 0) {
      return children.some((c) => pathname === c.href || pathname.startsWith(c.href + "/"));
    }
    if (!href) return false;
    if (href === "/dashboard" || href === "/super-admin") {
      return pathname === href || pathname === href + "/";
    }
    return pathname === href || pathname.startsWith(href + "/");
  };

  // Tooltips and flyouts open just right of the rail, whatever its width.
  const railEdge = () => (sidebarRef.current?.getBoundingClientRect().right ?? 50) + 8;

  const handleGroupClick = (label: string, el: HTMLButtonElement | null) => {
    if (!el) return;
    const rect = el.getBoundingClientRect();
    setFlyoutPos(rect.top);
    setOpenGroup(openGroup === label ? null : label);
  };

  const handleLogout = async () => {
    await logout();
    router.push("/login");
  };

  const openGroupItem = navItems.find((i) => i.label === openGroup);
  const settingsItem = navItems.find((item) => item.label === "Settings");
  // The menu's own Settings icon, so it matches everywhere else it appears.
  const SettingsIcon = (settingsItem?.icon as Icon | undefined) ?? Settings;

  const regularNavItems = navItems.filter((item) => {
    if (item.label === "Settings") return false;
    if (isMobile && item.hiddenOnMobile) return false;
    return true;
  });

  const fullName = user?.full_name || user?.email || "User";
  const userInitial = fullName.charAt(0).toUpperCase();
  const companyName = tenant?.name || "Agency";

  // Helper to render the avatar for both mobile/desktop contexts
  const renderAvatar = (size: "sm" | "md") => {
    const dims = { sm: "w-9 h-9", md: "w-10 h-10" };
    const textSize = size === "sm" ? "text-sm" : "text-base";

    const fallback = (
      <div
        className={`${dims[size]} rounded-ui flex items-center justify-center font-bold text-white bg-gradient-to-br from-blue-600 to-indigo-600 shadow-lg shadow-blue-500/20 flex-shrink-0 transition-transform duration-200 group-hover:scale-105 ${textSize}`}
      >
        {userInitial}
      </div>
    );

    if (user?.avatar_url) {
      return (
        <SecureImage
          src={user.avatar_url}
          alt={fullName}
          className={`${dims[size]} rounded-ui object-cover border border-[var(--color-surface-border)] flex-shrink-0 group-hover:scale-105 transition-transform duration-200`}
          fallback={fallback}
        />
      );
    }
    return fallback;
  };

  return (
    <>
      <aside
        ref={sidebarRef}
        className={`relative z-30 flex flex-col flex-shrink-0 
                   bg-[var(--color-bg)] 
                   border-r border-[var(--color-surface-border)] 
                   transition-colors duration-300
                   ${isMobile ? "w-72 h-full" : "h-full w-full"}`}
      >
        {/* ── Top Section (mobile drawer only): Profile + Close ──────────────
            The desktop rail has no logo: the RentalGarage wordmark lives in the topbar. */}
        {isMobile && (
          <div className="flex items-center justify-between gap-3 px-4 py-3.5 flex-shrink-0 border-b border-[var(--color-surface-border)]">
            <Link
              href={getProfilePathForRole(user?.role, user?.id)}
              onClick={() => onClose?.()}
              className="flex items-center gap-3 min-w-0 flex-1 group"
            >
              {renderAvatar("md")}
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-[var(--color-ink)] truncate leading-tight">{fullName}</p>
                <p className="text-2xs font-medium text-[var(--color-ink-muted)] truncate leading-tight mt-0.5">
                  {companyName}
                </p>
              </div>
            </Link>

            {onClose && (
              <button
                onClick={onClose}
                aria-label="Close menu"
                className="flex items-center justify-center w-9 h-9 rounded-ui text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface-hover)] transition-all active:scale-95 flex-shrink-0"
              >
                <X size={18} weight="regular" aria-hidden="true" />
              </button>
            )}
          </div>
        )}

        {/* ── Navigation ──────────────────────────────────────────────────── */}
        <nav
          className={`flex-1 flex flex-col overflow-y-auto custom-scrollbar ${isMobile ? "gap-1.5 px-3 py-4" : "gap-3 py-3"}`}
        >
          {regularNavItems.map((item) => {
            const active = isActive(item.href, item.children);
            const isGroupOpen = openGroup === item.label;

            let Icon: Icon | null = null;
            if (typeof item.icon === "string") {
              Icon = getIcon(item.icon);
            } else if (item.icon) {
              Icon = item.icon as Icon;
            }

            // Mobile drawer: colour only. The desktop rail uses railButton().
            const activeStateClass = active
              ? "text-[var(--color-primary)]"
              : "text-[var(--color-ink-subtle)] hover:text-[var(--color-ink-primary)]";

            return (
              <div key={item.label} className="relative group/nav">
                {item.href && !item.children ? (
                  <Link
                    href={item.href}
                    onMouseEnter={(e) => {
                      if (!isMobile) {
                        const rect = e.currentTarget.getBoundingClientRect();
                        setHoveredItem({ label: item.label, top: rect.top + rect.height / 2 });
                      }
                    }}
                    onMouseLeave={() => !isMobile && setHoveredItem(null)}
                    onClick={() => isMobile && onClose?.()}
                    aria-label={isMobile ? undefined : item.label}
                    aria-current={active ? "page" : undefined}
                    className={
                      isMobile
                        ? `relative flex items-center justify-start gap-3 px-4 h-12 rounded-ui transition-all duration-200 outline-none group/btn ${activeStateClass}`
                        : railButton(active)
                    }
                  >
                    {Icon && (
                      <Icon
                        size={isMobile ? 20 : RAIL_ICON}
                        weight={active ? "fill" : "regular"}
                        className={`transition-all duration-200 ${
                          isMobile ? "flex-shrink-0" : ""
                        } ${active ? "text-[var(--color-primary)]" : ""}`}
                        aria-hidden="true"
                      />
                    )}
                    {isMobile && (
                      <span
                        className={`text-sm font-medium ${
                          active ? "text-[var(--color-primary)]" : "text-[var(--color-ink)]"
                        }`}
                      >
                        {item.label}
                      </span>
                    )}
                  </Link>
                ) : (
                  <button
                    ref={(el) => {
                      buttonRefs.current[item.label] = el;
                    }}
                    onClick={() =>
                      isMobile
                        ? router.push(item.children?.[0]?.href || "#")
                        : handleGroupClick(item.label, buttonRefs.current[item.label])
                    }
                    onMouseEnter={(e) => {
                      if (!isMobile) {
                        const rect = e.currentTarget.getBoundingClientRect();
                        setHoveredItem({ label: item.label, top: rect.top + rect.height / 2 });
                      }
                    }}
                    onMouseLeave={() => !isMobile && setHoveredItem(null)}
                    aria-label={isMobile ? undefined : item.label}
                    aria-expanded={isMobile ? undefined : isGroupOpen}
                    className={
                      isMobile
                        ? `relative flex items-center justify-start gap-3 px-4 h-12 rounded-ui transition-all duration-200 outline-none group/btn ${
                            isGroupOpen || active
                              ? "text-[var(--color-primary)]"
                              : "text-[var(--color-ink-subtle)] hover:text-[var(--color-ink-primary)]"
                          }`
                        : railButton(isGroupOpen || active)
                    }
                  >
                    {Icon && (
                      <Icon
                        size={isMobile ? 20 : RAIL_ICON}
                        weight={isGroupOpen || active ? "fill" : "regular"}
                        className={`transition-all duration-200 ${
                          isMobile ? "flex-shrink-0" : ""
                        } ${isGroupOpen || active ? "text-[var(--color-primary)]" : ""}`}
                        aria-hidden="true"
                      />
                    )}
                    {isMobile && (
                      <>
                        <span
                          className={`text-sm font-medium ${
                            isGroupOpen || active ? "text-[var(--color-primary)]" : "text-[var(--color-ink)]"
                          }`}
                        >
                          {item.label}
                        </span>
                        <ChevronRight
                          size={16}
                          className={`ml-auto ${
                            isGroupOpen || active ? "text-[var(--color-primary)]" : "text-[var(--color-ink-subtle)]"
                          }`}
                          aria-hidden="true"
                        />
                      </>
                    )}
                    {!isMobile && (
                      <span
                        aria-hidden="true"
                        className={`absolute bottom-1 right-1 w-1 h-1 rounded-full transition-colors ${
                          isGroupOpen || active ? "bg-primary" : "bg-ink-subtle"
                        }`}
                      />
                    )}
                  </button>
                )}
              </div>
            );
          })}
        </nav>

        {/* ── Bottom Section: Settings & Logout ────────────────────────────── */}
        <div
          className={`flex-shrink-0 border-t border-[var(--color-surface-border)] ${isMobile ? "px-3 pb-4 pt-3 space-y-1.5" : "py-3 space-y-3"}`}
        >
          {settingsItem && (
            <Link
              href={settingsItem.href || "#"}
              onMouseEnter={(e) => {
                if (!isMobile) {
                  const rect = e.currentTarget.getBoundingClientRect();
                  setHoveredItem({ label: settingsItem.label, top: rect.top + rect.height / 2 });
                }
              }}
              onMouseLeave={() => !isMobile && setHoveredItem(null)}
              onClick={() => isMobile && onClose?.()}
              aria-label={isMobile ? undefined : settingsItem.label}
              aria-current={isActive(settingsItem.href) ? "page" : undefined}
              className={
                isMobile
                  ? `relative flex items-center justify-start gap-3 px-4 h-11 rounded-ui transition-all duration-200 outline-none group/btn ${
                      isActive(settingsItem.href)
                        ? "text-[var(--color-primary)]"
                        : "text-[var(--color-ink-subtle)] hover:text-[var(--color-ink-primary)] hover:bg-[var(--color-surface-hover)]"
                    }`
                  : `${railButton(isActive(settingsItem.href))} group/btn`
              }
            >
              <SettingsIcon
                size={isMobile ? 18 : RAIL_ICON}
                weight={isActive(settingsItem.href) ? "fill" : "regular"}
                className={`transition-all duration-500 ${
                  isActive(settingsItem.href) ? "text-[var(--color-primary)]" : ""
                } ${!isMobile && "group-hover/btn:rotate-[180deg] group-hover/btn:scale-110"}`}
                aria-hidden="true"
              />
              {isMobile && (
                <span
                  className={`text-sm font-medium ${
                    isActive(settingsItem.href) ? "text-[var(--color-primary)]" : "text-[var(--color-ink)]"
                  }`}
                >
                  Settings
                </span>
              )}
            </Link>
          )}

          <button
            onClick={handleLogout}
            onMouseEnter={(e) => {
              if (!isMobile) {
                const rect = e.currentTarget.getBoundingClientRect();
                setHoveredItem({ label: "Sign out", top: rect.top + rect.height / 2 });
              }
            }}
            onMouseLeave={() => !isMobile && setHoveredItem(null)}
            aria-label="Sign out"
            className={`group/logout relative flex items-center ${
              isMobile ? "justify-start gap-3 px-4 h-11 rounded-ui" : "justify-center w-10 h-10 mx-auto rounded-ui"
            } text-ink-muted hover:text-[var(--color-danger)] hover:bg-[var(--color-danger-bg)] transition-colors duration-150`}
          >
            <LogOut
              size={isMobile ? 18 : RAIL_ICON}
              weight="regular"
              className={`relative z-10 transition-transform duration-300 ${
                !isMobile && "group-hover/logout:translate-x-0.5"
              }`}
              aria-hidden="true"
            />
            {isMobile && <span className="text-sm font-medium">Sign out</span>}
          </button>
        </div>
      </aside>

      {/* ── PORTAL: Tooltip (Desktop Only) ────────────────────────────────── */}
      {!isMobile &&
        mounted &&
        hoveredItem &&
        !openGroup &&
        createPortal(
          <div
            className="pointer-events-none fixed whitespace-nowrap text-xs font-normal tracking-wide px-3 py-1.5 rounded-ui z-[9999] 
                     bg-[var(--color-ink-primary)] text-[var(--color-surface)]
                     shadow-[var(--shadow-dropdown)] animate-in fade-in zoom-in-95 duration-150"
            style={{
              left: `${railEdge()}px`,
              top: `${hoveredItem.top}px`,
              transform: "translateY(-50%)",
            }}
          >
            <span className="absolute right-full top-1/2 -translate-y-1/2 border-4 border-transparent border-r-[var(--color-ink-primary)]" />
            {hoveredItem.label}
          </div>,
          document.body
        )}

      {/* ── PORTAL: Flyout Panel (Desktop Only) ───────────────────────────── */}
      {!isMobile &&
        mounted &&
        openGroup &&
        openGroupItem?.children &&
        createPortal(
          <>
            <OverlayBackdrop onDismiss={() => setOpenGroup(null)} zIndexClassName="z-[9998]" />
            <div
              ref={flyoutRef}
              className="fixed z-[9999] w-[280px] overflow-y-auto animate-in slide-in-from-left-2 fade-in duration-200 custom-scrollbar"
              style={{
                left: `${railEdge()}px`,
                top: `${flyoutPos}px`,
                maxHeight: "calc(100vh - 4rem)",
              }}
            >
              <div className="p-4 rounded-ui bg-[var(--color-surface)] border border-[var(--color-surface-border)] shadow-[var(--shadow-dropdown)]">
                <div className="flex items-center gap-3 mb-4 pb-3 border-b border-[var(--color-surface-border)]">
                  <div className="w-8 h-8 rounded-ui flex items-center justify-center flex-shrink-0 bg-[var(--color-primary-muted)] border border-[var(--color-primary)]/20">
                    {openGroupItem.icon &&
                      (() => {
                        let Icon: Icon | null = null;
                        if (typeof openGroupItem.icon === "string") {
                          Icon = getIcon(openGroupItem.icon);
                        } else {
                          Icon = openGroupItem.icon as Icon;
                        }
                        return Icon ? (
                          <Icon size={16} weight="fill" className="text-[var(--color-primary)]" aria-hidden="true" />
                        ) : null;
                      })()}
                  </div>
                  <p className="text-2xs font-bold uppercase tracking-[0.15em] text-[var(--color-primary)]">
                    {openGroupItem.label}
                  </p>
                  <Sparkles size={12} className="text-[var(--color-primary)] ml-auto opacity-40" aria-hidden="true" />
                </div>

                <div className="space-y-1">
                  {openGroupItem.children.map((child) => {
                    const childActive = pathname === child.href || pathname.startsWith(child.href + "/");
                    let ChildIcon: Icon | null = null;
                    if (typeof (child as any).icon === "string") {
                      ChildIcon = getIcon((child as any).icon);
                    } else if ((child as any).icon) {
                      ChildIcon = (child as any).icon as Icon;
                    }

                    return (
                      <Link
                        key={child.href}
                        href={child.href}
                        className={`flex items-center gap-3 px-3 py-2.5 rounded-ui text-sm font-medium transition-all duration-150 group/child ${
                          childActive
                            ? "bg-[var(--color-primary-muted)] text-[var(--color-primary)]"
                            : "text-[var(--color-ink-subtle)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-ink-primary)]"
                        }`}
                      >
                        {ChildIcon && (
                          <ChildIcon
                            size={16}
                            weight={childActive ? "fill" : "regular"}
                            className={`flex-shrink-0 ${
                              childActive ? "text-[var(--color-primary)]" : "text-[var(--color-ink-subtle)]"
                            }`}
                            aria-hidden="true"
                          />
                        )}
                        <span className="flex-1">{child.label}</span>
                        {childActive && (
                          <ChevronRight
                            size={14}
                            weight="bold"
                            className="text-[var(--color-primary)]"
                            aria-hidden="true"
                          />
                        )}
                      </Link>
                    );
                  })}
                </div>
              </div>
            </div>
          </>,
          document.body
        )}
    </>
  );
}
