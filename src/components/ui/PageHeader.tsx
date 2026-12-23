"use client";
import React from "react";
import { CaretLeft } from "@phosphor-icons/react/ssr";
import type { Icon } from "@phosphor-icons/react";

interface Action {
  label: string;
  onClick: () => void;
  icon?: Icon;
  variant?: "primary" | "secondary" | "ghost" | "danger";
  disabled?: boolean;
}

interface PageHeaderProps {
  title: string;
  subtitle?: React.ReactNode;
  /** A Phosphor icon component, or an icon element (it is restyled to fit the tinted square). */
  icon?: Icon | React.ReactElement;
  actions?: Action[];
  breadcrumb?: { label: string; href?: string }[];
  /** Shows a back button before the title. */
  onBack?: () => void;
  backLabel?: string;
  /** Hide the icon and title on phones (the top bar shows the title there) but keep the right-hand slot. */
  hideTitleOnPhone?: boolean;
  /** Width below which the title and the right-hand slot stack. */
  stackBelow?: "sm" | "lg";
  /** Show the right-hand slot only from this width up (e.g. tabs that the phone toolbar replaces). */
  actionsFrom?: "md" | "lg";
  /** Extra classes for the whole header, e.g. "hidden sm:block". */
  className?: string;
  children?: React.ReactNode;
}

const ROW_LAYOUT = {
  sm: "flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between",
  lg: "flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between",
};

const ACTIONS_DISPLAY = { always: "flex", md: "hidden md:flex", lg: "hidden lg:flex" };

function HeaderIcon({ icon: IconOrElement }: { icon: Icon | React.ReactElement }) {
  if (React.isValidElement(IconOrElement)) {
    return React.cloneElement(IconOrElement as React.ReactElement<Record<string, unknown>>, {
      size: 20,
      weight: "light",
      className: "text-primary-text",
      "aria-hidden": true,
    });
  }
  const IconComponent = IconOrElement as Icon;
  return <IconComponent size={20} className="text-primary-text" weight="light" aria-hidden="true" />;
}

/** Nearest ancestor that scrolls vertically (the shell's content column). */
function scrollParentOf(el: HTMLElement): HTMLElement | null {
  let node = el.parentElement;
  while (node) {
    const { overflowY } = getComputedStyle(node);
    if (overflowY === "auto" || overflowY === "scroll") return node;
    node = node.parentElement;
  }
  return null;
}

/**
 * True while a sticky element is pinned to the top of its scroll area,
 * i.e. the page has scrolled and content is passing underneath it.
 */
function useStuckToTop<T extends HTMLElement>() {
  const ref = React.useRef<T>(null);
  const [stuck, setStuck] = React.useState(false);

  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const scroller = scrollParentOf(el);
    if (!scroller) return;
    let frame = 0;
    const measure = () => {
      frame = 0;
      const pinned =
        getComputedStyle(el).position === "sticky" &&
        scroller.scrollTop > 0 &&
        el.getBoundingClientRect().top <= scroller.getBoundingClientRect().top + 1;
      setStuck(pinned);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    measure();
    scroller.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      scroller.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return { ref, stuck };
}

const actionStyles = {
  primary: "btn btn-primary",
  secondary: "btn btn-secondary",
  ghost: "btn btn-ghost",
  danger: "btn btn-danger",
};

export default function PageHeader({
  title,
  subtitle,
  icon,
  actions = [],
  breadcrumb = [],
  onBack,
  backLabel = "Back",
  hideTitleOnPhone = false,
  stackBelow = "sm",
  actionsFrom,
  className = "",
  children,
}: PageHeaderProps) {
  const { ref, stuck } = useStuckToTop<HTMLDivElement>();

  return (
    <div
      ref={ref}
      data-stuck={stuck || undefined}
      className={`mb-6 lg:sticky lg:top-0 lg:z-30 lg:-mt-4 lg:pt-4 bg-bg ${className}`}
    >
      {/* Breadcrumb */}
      {breadcrumb.length > 0 && (
        <nav className="flex items-center gap-1.5 mb-2">
          {breadcrumb.map((crumb, i) => (
            <React.Fragment key={i}>
              {i > 0 && <span className="text-ink-subtle text-xs">/</span>}
              {crumb.href ? (
                <a href={crumb.href} className="text-xs text-ink-muted hover:text-primary transition-colors">
                  {crumb.label}
                </a>
              ) : (
                <span className="text-xs text-ink-subtle">{crumb.label}</span>
              )}
            </React.Fragment>
          ))}
        </nav>
      )}

      {/* Main row */}
      <div className={ROW_LAYOUT[stackBelow]}>
        {/* Left — title block */}
        <div className={`${hideTitleOnPhone ? "hidden sm:flex" : "flex"} items-center gap-3 min-w-0`}>
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              aria-label={backLabel}
              title={backLabel}
              className="w-10 h-10 rounded-ui border border-surface-border flex items-center justify-center flex-shrink-0 text-ink-muted cursor-pointer transition-[color,background-color,border-color] duration-200 hover:border-primary/30 hover:bg-surface-hover hover:text-ink-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
            >
              <CaretLeft size={18} aria-hidden="true" />
            </button>
          )}
          {icon && (
            <div className="hidden sm:flex w-10 h-10 rounded-ui items-center justify-center flex-shrink-0 bg-primary-muted">
              <HeaderIcon icon={icon} />
            </div>
          )}
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-bold text-ink-primary leading-tight truncate">{title}</h1>
            {subtitle && <p className="text-sm text-ink-muted mt-0.5 leading-snug break-words">{subtitle}</p>}
          </div>
        </div>

        {/* Right — actions */}
        {(actions.length > 0 || children) && (
          <div className={`${ACTIONS_DISPLAY[actionsFrom ?? "always"]} items-center gap-2 min-w-0 sm:flex-shrink-0`}>
            {actions.map((action, i) => {
              const ActionIcon = action.icon;
              return (
                <button
                  key={i}
                  onClick={action.onClick}
                  disabled={action.disabled}
                  className={actionStyles[action.variant ?? "primary"]}
                >
                  {ActionIcon && <ActionIcon size={16} weight="regular" aria-hidden="true" />}
                  {action.label}
                </button>
              );
            })}
            {children}
          </div>
        )}
      </div>

      {/* Divider — gains a soft shadow once the header is frozen and content slides under it */}
      <div
        className={`mt-4 h-px bg-surface-border transition-shadow duration-200 ${
          stuck ? "lg:shadow-[var(--shadow-md)]" : ""
        }`}
      />
    </div>
  );
}
