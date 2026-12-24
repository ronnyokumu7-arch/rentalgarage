"use client";

import { useSiteBrand } from "@/context/site-brand";
import BrandArt from "@/components/brand/BrandArt";
import { useState, useRef, useEffect, useCallback } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import {
  MagnifyingGlass as Search,
  User,
  SignOut as LogOut,
  CaretRight as ChevronRight,
  Command,
  Sparkle as Sparkles,
  Question as HelpCircle,
  CreditCard,
  Users,
  CalendarDots as CalendarDays,
  Car,
  CaretDown as ChevronDown,
  Buildings as Building2,
  X,
} from "@phosphor-icons/react/ssr";
import { useAuth } from "@/context/auth-context";
import MobileSearchModal from "@/components/search/MobileSearchModal";
import DesktopSearchDropdown from "@/components/search/DesktopSearchDropdown";
import SecureImage from "@/components/ui/SecureImage";
import ThemeToggle from "@/components/layout/ThemeToggle";
import TopBarBrand from "@/components/layout/topbar/TopBarBrand";
import { getProfilePathForRole } from "@/lib/auth-routing";
import TopBarPageTitle from "@/components/layout/topbar/TopBarPageTitle";
import { emitMobileHeaderExpanded } from "@/hooks/useMobileHeaderExpanded";
import { navIconMap } from "@/lib/nav-config";

// ✅ NEW: Notification imports
import NotificationDropdown from "@/components/notifications/NotificationDropdown";

interface SearchScope {
  id: string;
  label: string;
  placeholder: string;
  icon?: React.ElementType;
  isBrand?: boolean;
}

const SEARCH_SCOPES: SearchScope[] = [
  { id: "all", label: "All", placeholder: "Search anything...", isBrand: true },
  { id: "clients", label: "Clients", placeholder: "Search clients...", icon: Users },
  { id: "bookings", label: "Bookings", placeholder: "Search bookings...", icon: CalendarDays },
  { id: "fleet", label: "Fleet", placeholder: "Search fleet...", icon: Car },
];

/**
 * ✅ Resolves the appropriate icon for the page based on the URL path,
 * pulling directly from the shared navIconMap.
 */
const getPageIcon = (pathname: string) => {
  if (pathname.startsWith("/dashboard/fleet")) return navIconMap["Fleet"];
  if (pathname.startsWith("/dashboard/bookings")) return navIconMap["Bookings"];
  if (pathname.startsWith("/dashboard/clients")) return navIconMap["Clients"];
  if (pathname.startsWith("/dashboard/financials")) return navIconMap["Financials"];
  if (pathname.startsWith("/dashboard/settings")) return navIconMap["Settings"];
  if (pathname.startsWith("/dashboard/users")) return navIconMap["Team"];
  return navIconMap["Dashboard"];
};

interface TopbarProps {
  pageTitle?: string;
  pageDescription?: string;
  onInfoClick?: () => void;
}

export default function Topbar({ pageTitle, pageDescription, onInfoClick }: TopbarProps) {
  // "All" scope mark: the site's initials (RG, or R on app.royride.com).
  const siteBrand = useSiteBrand();
  const brandInitials = siteBrand.signIn.initials;
  const hasBrandArt = Boolean(siteBrand.art);
  const { user, tenant, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  const [showUserMenu, setShowUserMenu] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [showScopeMenu, setShowScopeMenu] = useState(false);
  const [activeScope, setActiveScope] = useState<SearchScope>(SEARCH_SCOPES[0]);
  const [searchQuery, setSearchQuery] = useState("");
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [desktopDropdownOpen, setDesktopDropdownOpen] = useState(false);
  const [mobileHeaderExpanded, setMobileHeaderExpanded] = useState(false);

  const menuRef = useRef<HTMLDivElement>(null);
  const scopeRef = useRef<HTMLDivElement>(null);
  const desktopSearchRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const handleClickOutside = useCallback((e: MouseEvent) => {
    if (menuRef.current && !menuRef.current.contains(e.target as Node)) setShowUserMenu(false);
    if (scopeRef.current && !scopeRef.current.contains(e.target as Node)) setShowScopeMenu(false);
    if (desktopSearchRef.current && !desktopSearchRef.current.contains(e.target as Node)) {
      setDesktopDropdownOpen(false);
    }
    // Note: NotificationDropdown handles its own click-outside internally
  }, []);

  const handleEscapeKey = useCallback((e: KeyboardEvent) => {
    if (e.key === "Escape") {
      setShowUserMenu(false);
      setShowScopeMenu(false);
      setDesktopDropdownOpen(false);
      setMobileHeaderExpanded(false);
    }
  }, []);

  useEffect(() => {
    if (!showUserMenu && !showScopeMenu && !desktopDropdownOpen) return;
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscapeKey);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscapeKey);
    };
  }, [showUserMenu, showScopeMenu, desktopDropdownOpen, handleClickOutside, handleEscapeKey]);

  useEffect(() => {
    setShowUserMenu(false);
    setShowScopeMenu(false);
    setMobileSearchOpen(false);
    setDesktopDropdownOpen(false);
    setMobileHeaderExpanded(false);
  }, [pathname]);

  useEffect(() => {
    emitMobileHeaderExpanded(mobileHeaderExpanded);
  }, [mobileHeaderExpanded]);

  useEffect(() => {
    if (!mobileHeaderExpanded) return;

    const collapse = () => setMobileHeaderExpanded(false);

    window.addEventListener("scroll", collapse, { passive: true, capture: true });
    document.addEventListener("touchmove", collapse, { passive: true });

    return () => {
      window.removeEventListener("scroll", collapse, { capture: true } as EventListenerOptions);
      document.removeEventListener("touchmove", collapse);
    };
  }, [mobileHeaderExpanded]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
        if (searchQuery.trim().length > 0) setDesktopDropdownOpen(true);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [searchQuery]);

  const handleSearchSubmit = () => {
    const q = searchQuery.trim();
    if (!q) return;
    const scope = activeScope.id === "all" ? "" : `&scope=${activeScope.id}`;
    setDesktopDropdownOpen(false);
    router.push(`/dashboard/search?q=${encodeURIComponent(q)}${scope}`);
  };

  /** Empties the search and closes the results, keeping the cursor in the box. */
  const clearSearch = () => {
    setSearchQuery("");
    setDesktopDropdownOpen(false);
    searchInputRef.current?.focus();
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleSearchSubmit();
    } else if (e.key === "Escape" && searchQuery) {
      e.preventDefault();
      clearSearch();
    }
  };

  const companyName = user?.role === "super_admin" ? "Rental Garage" : tenant?.name || "Agency";
  const isSuperAdmin = user?.role === "super_admin";
  const fullName = user?.full_name || user?.email || "User";
  const jobTitle = user?.job_title || (isSuperAdmin ? "System Admin" : user?.role?.replace("_", " ") || "Team Member");

  const renderAvatar = (size: "md" | "lg") => {
    const dims = { md: "w-9 h-9", lg: "w-12 h-12" };
    const iconSizes = { md: 16, lg: 22 };

    const fallbackAvatar = (
      <div
        className={`${dims[size]} rounded-full flex items-center justify-center bg-gradient-to-br from-blue-600 to-indigo-600 shadow-md shadow-blue-500/20 ring-2 ring-surface`}
      >
        <User size={iconSizes[size]} className="text-white" weight="regular" aria-hidden="true" />
      </div>
    );

    if (user?.avatar_url) {
      return (
        <SecureImage
          src={user.avatar_url}
          alt={fullName}
          className={`${dims[size]} rounded-full object-cover border border-surface-border`}
          fallback={fallbackAvatar}
        />
      );
    }

    return fallbackAvatar;
  };

  const renderScopeMark = (scope: SearchScope, size: number = 13) => {
    if (scope.isBrand) {
      if (hasBrandArt) return <BrandArt kind="mark" className="h-3 flex-shrink-0" />;
      return (
        <span
          className="text-primary font-black flex items-center justify-center flex-shrink-0"
          style={{
            fontSize: `${size + 1}px`,
            letterSpacing: "-0.04em",
            lineHeight: 1,
          }}
        >
          {brandInitials}
        </span>
      );
    }
    if (scope.icon) {
      const Icon = scope.icon;
      return <Icon size={size} weight="regular" className="flex-shrink-0 text-primary" aria-hidden="true" />;
    }
    return <Sparkles size={size} weight="regular" className="flex-shrink-0 text-primary" aria-hidden="true" />;
  };

  const hasPageHeader = Boolean(pageTitle && pageDescription);
  const PageIcon = getPageIcon(pathname);

  return (
    <>
      <header
        className={`
          sticky top-0 z-40 bg-[var(--color-topbar,var(--color-bg))]
          transition-all duration-300
          sm:h-16
          ${hasPageHeader && mobileHeaderExpanded ? "h-auto" : "h-14"}
        `}
        style={{ transform: "translateZ(0)" }}
      >
        {hasPageHeader && mobileHeaderExpanded ? (
          <div className="sm:hidden flex flex-col">
            <div className="h-14 flex items-center gap-2 px-3">
              <div className="flex-1 min-w-0">
                <TopBarPageTitle
                  title={pageTitle!}
                  icon={PageIcon}
                  expanded
                  onToggleExpanded={() => setMobileHeaderExpanded(false)}
                  onInfoClick={onInfoClick}
                />
              </div>

              <div className="flex items-center gap-1.5 flex-shrink-0">
                <ThemeToggle saveToAccount />
                <NotificationDropdown /> {/* ✅ Mobile Expanded Header */}
                <button
                  onClick={() => setMobileSearchOpen(true)}
                  className="flex items-center justify-center w-9 h-9 rounded-ui text-ink-muted hover:bg-surface-hover hover:text-ink transition-all duration-200 active:scale-95"
                  aria-label="Search"
                >
                  <Search size={17} weight="light" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="px-4 pb-4 animate-in fade-in slide-in-from-top-1 animate-duration-200">
              <p className="text-sm leading-relaxed text-ink-muted">{pageDescription}</p>
            </div>
          </div>
        ) : (
          <div className="h-14 sm:h-16 flex items-center gap-2 sm:gap-4 px-3 sm:px-6">
            <div className="flex flex-col justify-center flex-shrink min-w-0 sm:hidden">
              {hasPageHeader ? (
                <TopBarPageTitle
                  title={pageTitle!}
                  icon={PageIcon}
                  expanded={false}
                  onToggleExpanded={() => setMobileHeaderExpanded(true)}
                  onInfoClick={onInfoClick}
                />
              ) : (
                <TopBarBrand />
              )}
            </div>

            <div className="hidden sm:block flex-shrink-0">
              <TopBarBrand />
            </div>

            <div className="hidden sm:flex flex-1 max-w-[864px] mx-auto">
              <div
                ref={desktopSearchRef}
                className={`relative w-full transition-transform duration-300 origin-center ${
                  searchFocused ? "scale-[1.02]" : "scale-100"
                }`}
              >
                <div
                  className={`
                    flex items-center gap-1.5 h-10 pl-1.5 pr-3 rounded-full
                    border transition-all duration-200
                    ${
                      searchFocused
                        ? "border-surface-border bg-surface shadow-sm shadow-black/5"
                        : "border-surface-border bg-transparent hover:border-primary/30"
                    }
                  `}
                >
                  <div ref={scopeRef} className="relative flex-shrink-0">
                    <button
                      type="button"
                      onClick={() => setShowScopeMenu(!showScopeMenu)}
                      className={`flex items-center gap-1 h-7.5 pl-2 pr-1.5 rounded-full transition-colors ${
                        showScopeMenu ? "bg-primary/15" : "bg-primary/8 hover:bg-primary/12"
                      }`}
                      aria-label={`Search scope: ${activeScope.label}`}
                      aria-haspopup="true"
                      aria-expanded={showScopeMenu}
                    >
                      {renderScopeMark(activeScope, 12)}
                      <ChevronDown
                        size={12}
                        weight="bold"
                        className="text-ink-muted flex-shrink-0"
                        aria-hidden="true"
                      />
                    </button>

                    {showScopeMenu && (
                      <div className="absolute left-0 top-full mt-2 w-48 bg-surface border border-surface-border rounded-ui shadow-[var(--shadow-dropdown)] z-[9999] overflow-hidden animate-in fade-in zoom-in-95 animate-duration-150">
                        <div className="px-3 py-2 border-b border-surface-border">
                          <p className="text-2xs font-bold uppercase tracking-wider text-ink-muted">Search in</p>
                        </div>
                        <div className="py-1">
                          {SEARCH_SCOPES.map((scope) => {
                            const isActive = activeScope.id === scope.id;
                            return (
                              <button
                                key={scope.id}
                                type="button"
                                onClick={() => {
                                  setActiveScope(scope);
                                  setShowScopeMenu(false);
                                  searchInputRef.current?.focus();
                                  if (searchQuery.trim().length > 0) setDesktopDropdownOpen(true);
                                }}
                                className={`w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium transition-colors ${
                                  isActive ? "bg-primary/10 text-primary" : "text-ink hover:bg-surface-hover"
                                }`}
                              >
                                <span className="flex items-center justify-center w-4 h-4 flex-shrink-0">
                                  {renderScopeMark(scope, 12)}
                                </span>
                                <span className="flex-1 text-left">{scope.label}</span>
                                {isActive && <ChevronRight size={12} aria-hidden="true" />}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="w-px h-4 bg-surface-border flex-shrink-0" />

                  <input
                    ref={searchInputRef}
                    type="text"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setDesktopDropdownOpen(e.target.value.trim().length > 0);
                    }}
                    onKeyDown={handleSearchKeyDown}
                    placeholder={activeScope.placeholder}
                    className="flex-1 bg-transparent text-sm text-ink placeholder:text-ink-subtle outline-none min-w-0"
                    onFocus={() => {
                      setSearchFocused(true);
                      if (searchQuery.trim().length > 0) setDesktopDropdownOpen(true);
                    }}
                    onBlur={() => setSearchFocused(false)}
                  />

                  {searchQuery ? (
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={clearSearch}
                      aria-label="Clear search"
                      title="Clear search (Esc)"
                      className="flex items-center justify-center w-6 h-6 -mr-1.5 rounded-full flex-shrink-0 text-ink-muted cursor-pointer transition-colors duration-150 hover:bg-surface-hover hover:text-ink-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                    >
                      <X size={14} weight="bold" aria-hidden="true" />
                    </button>
                  ) : (
                    <div className="flex items-center gap-1 flex-shrink-0">
                      <kbd className="flex items-center justify-center w-5 h-5 rounded-ui text-2xs font-semibold text-ink-subtle border border-surface-border bg-surface-hover">
                        <Command size={9} weight="bold" aria-hidden="true" />
                      </kbd>
                      <kbd className="flex items-center justify-center px-1.5 h-5 rounded-ui text-2xs font-semibold text-ink-subtle border border-surface-border bg-surface-hover">
                        K
                      </kbd>
                    </div>
                  )}
                </div>

                {desktopDropdownOpen && searchQuery.trim().length > 0 && (
                  <DesktopSearchDropdown
                    query={searchQuery}
                    scope={activeScope.id as "all" | "clients" | "bookings" | "fleet"}
                    onSubmit={handleSearchSubmit}
                    onResultClick={() => {
                      setDesktopDropdownOpen(false);
                      setSearchQuery("");
                    }}
                  />
                )}
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2.5 flex-shrink-0 ml-auto">
              <ThemeToggle saveToAccount />
              <div className="w-px h-6 bg-surface-border mx-0.5 sm:mx-1" />
              <NotificationDropdown /> {/* ✅ Desktop Header */}
              <div className="w-px h-6 bg-surface-border mx-0.5 sm:mx-1 hidden lg:block" />
              <div ref={menuRef} className="hidden lg:block relative">
                <button
                  onClick={() => setShowUserMenu(!showUserMenu)}
                  className="flex items-center justify-center rounded-full hover:opacity-90 transition-all duration-200 active:scale-95"
                  aria-label="Open user menu"
                  aria-haspopup="true"
                  aria-expanded={showUserMenu}
                >
                  <div className="relative flex-shrink-0">{renderAvatar("md")}</div>
                </button>

                {showUserMenu && (
                  <div className="absolute right-0 top-[calc(100%+8px)] w-[calc(100vw-2rem)] sm:w-[300px] max-w-[300px] rounded-ui bg-surface border border-surface-border shadow-[var(--shadow-dropdown)] z-[9999] overflow-hidden animate-in slide-up fade-in animate-duration-200">
                    <div className="px-4 pt-4 pb-3 border-b border-surface-border">
                      <div className="flex items-center gap-3">
                        <div className="relative flex-shrink-0">
                          {renderAvatar("lg")}
                          <span className="absolute bottom-0 right-0 w-2 h-2 rounded-full bg-emerald-400" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-bold text-ink truncate leading-tight">{fullName}</p>
                          <p className="text-xs text-ink-muted truncate mt-0.5 capitalize flex items-center gap-1.5">
                            <span className="font-medium text-ink-subtle">{jobTitle}</span>
                            <span className="text-ink-faint font-light">|</span>
                            <span className="truncate">{companyName}</span>
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="px-2 py-2 space-y-0.5">
                      <Link
                        href={getProfilePathForRole(user?.role, user?.id)}
                        className="flex items-center gap-3 px-3 py-2.5 rounded-ui text-sm text-ink hover:bg-surface-hover transition-all duration-150 group"
                      >
                        <User
                          size={16}
                          weight="light"
                          className="text-ink-muted group-hover:text-primary transition-colors"
                          aria-hidden="true"
                        />
                        <span className="flex-1 font-medium">User Profile</span>
                        <ChevronRight
                          size={14}
                          className="text-ink-subtle opacity-0 group-hover:opacity-100 transition-opacity"
                          aria-hidden="true"
                        />
                      </Link>

                      <Link
                        href={
                          isSuperAdmin ? "/super-admin/settings" : "/dashboard/settings?tab=general&module=business"
                        }
                        className="flex items-center gap-3 px-3 py-2.5 rounded-ui text-sm text-ink hover:bg-surface-hover transition-all duration-150 group"
                      >
                        <Building2
                          size={16}
                          weight="light"
                          className="text-ink-muted group-hover:text-primary transition-colors"
                          aria-hidden="true"
                        />
                        <span className="flex-1 font-medium">Business Profile</span>
                        <ChevronRight
                          size={14}
                          className="text-ink-subtle opacity-0 group-hover:opacity-100 transition-opacity"
                          aria-hidden="true"
                        />
                      </Link>

                      <Link
                        href="/dashboard/financials?tab=invoices"
                        className="flex items-center gap-3 px-3 py-2.5 rounded-ui text-sm text-ink hover:bg-surface-hover transition-all duration-150 group"
                      >
                        <CreditCard
                          size={16}
                          weight="light"
                          className="text-ink-muted group-hover:text-primary transition-colors"
                          aria-hidden="true"
                        />
                        <span className="flex-1 font-medium">Billing & Invoices</span>
                        <ChevronRight
                          size={14}
                          className="text-ink-subtle opacity-0 group-hover:opacity-100 transition-opacity"
                          aria-hidden="true"
                        />
                      </Link>

                      <Link
                        href="/help"
                        className="flex items-center gap-3 px-3 py-2.5 rounded-ui text-sm text-ink hover:bg-surface-hover transition-all duration-150 group"
                      >
                        <HelpCircle
                          size={16}
                          weight="light"
                          className="text-ink-muted group-hover:text-primary transition-colors"
                          aria-hidden="true"
                        />
                        <span className="flex-1 font-medium">Help Center</span>
                        <ChevronRight
                          size={14}
                          className="text-ink-subtle opacity-0 group-hover:opacity-100 transition-opacity"
                          aria-hidden="true"
                        />
                      </Link>
                    </div>

                    <div className="h-px bg-surface-border mx-3 my-1" />

                    <div className="px-2 py-2">
                      <button
                        onClick={logout}
                        className="w-full flex items-center gap-3 px-3 py-2.5 rounded-ui text-sm font-medium text-danger-text hover:bg-danger-bg dark:hover:bg-rose-500/10 transition-all duration-150 group"
                      >
                        <LogOut size={16} weight="light" className="text-danger-text" aria-hidden="true" />
                        <span className="flex-1 text-left">Sign out</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
              <button
                onClick={() => setMobileSearchOpen(true)}
                className="sm:hidden flex items-center justify-center w-9 h-9 rounded-ui text-ink-muted hover:bg-surface-hover hover:text-ink transition-all duration-200 active:scale-95"
                aria-label="Search"
              >
                <Search size={17} weight="light" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </header>

      <MobileSearchModal open={mobileSearchOpen} onClose={() => setMobileSearchOpen(false)} />
    </>
  );
}
