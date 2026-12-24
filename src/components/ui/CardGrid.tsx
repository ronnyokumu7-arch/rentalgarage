// src/components/ui/CardGrid.tsx
"use client";

import { Fragment, useState, useEffect, useRef, useCallback } from "react";
import { DotsThreeVertical as MoreVertical, X } from "@phosphor-icons/react/ssr";
import OverlayPortal from "./OverlayPortal";

export interface RowAction<T> {
  label: string;
  icon?: React.ElementType;
  onClick: (item: T) => void;
  separator?: boolean;
  disabled?: boolean;
  variant?: "default" | "danger" | "primary";
}

export interface CardRenderProps<T> {
  item: T;
  onTitleClick: (item: T) => void;
}

interface CardGridProps<T> {
  data: T[];
  renderCardHeader: (props: CardRenderProps<T>) => React.ReactNode;
  renderCardBody: (props: CardRenderProps<T>) => React.ReactNode;
  renderCardFooter?: (props: CardRenderProps<T>) => React.ReactNode;
  getCardId: (item: T) => string | number;
  /** A card to mark and scroll into view, e.g. the contract a link points at. */
  highlightId?: string | number | null;
  rowActions?: ((item: T) => RowAction<T>[]) | RowAction<T>[];
  emptyMessage?: string;
  emptySubMessage?: string;
  loading?: boolean;
  loadingSkeletons?: number;
  cardClassName?: string;
  headerClassName?: string;
  bodyClassName?: string;
  footerClassName?: string;
  compact?: boolean;
  onCardClick?: (item: T) => void;
  maxHeight?: string | number;
  containerClassName?: string;
  showGlassEffect?: boolean;
  renderActionSheetBadge?: (item: T) => React.ReactNode;
}

export default function CardGrid<T>({
  data,
  renderCardHeader,
  renderCardBody,
  renderCardFooter,
  getCardId,
  highlightId = null,
  rowActions,
  emptyMessage = "No items found",
  emptySubMessage = "Try adjusting your filters",
  loading = false,
  loadingSkeletons = 3,
  cardClassName = "",
  headerClassName = "",
  bodyClassName = "",
  footerClassName = "",
  compact = false,
  onCardClick,
  maxHeight = "none",
  containerClassName = "",
  showGlassEffect = false,
  renderActionSheetBadge,
}: CardGridProps<T>) {
  // Scrolls the highlighted card into view when it first appears (a stable
  // callback ref runs on mount, not on every render).
  const scrollIntoViewOnce = useCallback((el: HTMLDivElement | null) => {
    el?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, []);
  const [openActionId, setOpenActionId] = useState<string | number | null>(null);
  const [dropdownPos, setDropdownPos] = useState<{ top: number; right: number } | null>(null);
  const [touchAnchor, setTouchAnchor] = useState<{ x: number; y: number } | null>(null);
  const [mounted, setMounted] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const actionButtonRef = useRef<HTMLButtonElement | null>(null);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  const touchStartPos = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    setMounted(true);
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  useEffect(() => {
    if (!openActionId) return;
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      const isInsideTrigger = target.closest(`[data-card-actions="${openActionId}"]`);
      const isInsideMenu = target.closest(`[data-dropdown-menu="${openActionId}"]`);
      if (!isInsideTrigger && !isInsideMenu) {
        setOpenActionId(null);
        setDropdownPos(null);
      }
    };
    document.addEventListener("click", handleClickOutside);
    return () => document.removeEventListener("click", handleClickOutside);
  }, [openActionId]);

  useEffect(() => {
    if (openActionId === null) return;
    const close = () => {
      setOpenActionId(null);
      setDropdownPos(null);
      setTouchAnchor(null);
    };
    window.addEventListener("scroll", close, true);
    if (!isMobile) window.addEventListener("resize", close);
    return () => {
      window.removeEventListener("scroll", close, true);
      if (!isMobile) window.removeEventListener("resize", close);
    };
  }, [openActionId, isMobile]);

  useEffect(() => {
    if (openActionId === null) return;
    const stillPresent = data.some((d) => getCardId(d) === openActionId);
    if (!stillPresent) {
      setOpenActionId(null);
      setDropdownPos(null);
      setTouchAnchor(null);
    }
  }, [data, openActionId, getCardId]);

  useEffect(() => {
    if (!openActionId) return;
    const handleTouchOutside = (event: TouchEvent) => {
      const target = event.target as HTMLElement;
      const isInsideTrigger = target.closest(`[data-card-actions="${openActionId}"]`);
      const isInsideMenu = target.closest(`[data-dropdown-menu="${openActionId}"]`);
      if (!isInsideTrigger && !isInsideMenu) {
        setOpenActionId(null);
        setDropdownPos(null);
      }
    };
    document.addEventListener("touchstart", handleTouchOutside, { passive: true });
    return () => document.removeEventListener("touchstart", handleTouchOutside);
  }, [openActionId]);

  const calculateDropdownPosition = useCallback(
    (buttonRect: DOMRect, actions: RowAction<T>[]): { top: number; right: number } => {
      if (!actions.length) return { top: 0, right: 0 };

      const separators = actions.filter((a) => a.separator).length;
      const estHeight = actions.length * 41 + separators * 9 + 8;

      const spaceBelow = window.innerHeight - buttonRect.bottom;
      const spaceAbove = buttonRect.top;

      let top: number;
      let right: number;

      if (spaceBelow >= estHeight + 12) {
        top = buttonRect.bottom + 8;
      } else if (spaceAbove >= estHeight + 12) {
        top = buttonRect.top - estHeight - 8;
      } else {
        top = Math.max(8, (window.innerHeight - estHeight) / 2);
      }

      const dropdownWidth = 224;
      right = Math.max(8, window.innerWidth - buttonRect.right);

      const leftPosition = window.innerWidth - right - dropdownWidth;
      if (leftPosition < 8) {
        right = window.innerWidth - 8 - dropdownWidth;
      }

      return { top, right };
    },
    []
  );

  const handleToggleActions = useCallback(
    (e: React.MouseEvent | React.TouchEvent, item: T, touchPoint?: { x: number; y: number }) => {
      e.stopPropagation();
      e.preventDefault();

      const id = getCardId(item);

      if (openActionId === id) {
        setOpenActionId(null);
        setDropdownPos(null);
        setTouchAnchor(null);
        return;
      }

      const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();

      if (isMobile) {
        const clientX = touchPoint?.x ?? rect.left + rect.width / 2;
        const clientY = touchPoint?.y ?? rect.top + rect.height / 2;
        setTouchAnchor({ x: clientX, y: clientY });
        setOpenActionId(id);
        setDropdownPos(null);
        return;
      }

      const actionList = typeof rowActions === "function" ? rowActions(item) : rowActions || [];
      const position = calculateDropdownPosition(rect, actionList);

      setOpenActionId(id);
      setDropdownPos(position);
    },
    [getCardId, openActionId, calculateDropdownPosition, isMobile, rowActions]
  );

  const handleCardClick = useCallback(
    (item: T) => {
      if (onCardClick) onCardClick(item);
    },
    [onCardClick]
  );

  const renderSkeletons = () => {
    const count = loadingSkeletons > 0 ? loadingSkeletons : 3;
    return (
      <div className="space-y-3 p-4">
        {[...Array(count)].map((_, i) => (
          <div
            key={i}
            className={`p-4 rounded-ui bg-[var(--color-surface-hover)]/40 border border-[var(--color-surface-border)] animate-pulse ${
              compact ? "p-3" : "p-4"
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div className="w-10 h-10 rounded-full bg-[var(--color-surface)] border border-[var(--color-surface-border)] flex-shrink-0" />
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="h-4 bg-[var(--color-surface-hover)] rounded-ui w-3/4" />
                  <div className="h-3 bg-[var(--color-surface-hover)] rounded-ui w-1/2" />
                </div>
              </div>
              <div className="w-8 h-8 rounded-ui bg-[var(--color-surface-hover)] flex-shrink-0" />
            </div>
          </div>
        ))}
      </div>
    );
  };

  const renderEmptyState = () => (
    <div className="flex items-center justify-center h-full min-h-[200px] p-12 text-center">
      <div>
        <div className="w-16 h-16 rounded-ui bg-[var(--color-surface-hover)] border border-[var(--color-surface-border)] flex items-center justify-center mx-auto mb-4">
          <MoreVertical size={24} className="text-[var(--color-ink-subtle)]" aria-hidden="true" />
        </div>
        <h3 className="text-base font-bold text-[var(--color-ink)] mb-2">{emptyMessage}</h3>
        {emptySubMessage && <p className="text-sm text-[var(--color-ink-muted)]">{emptySubMessage}</p>}
      </div>
    </div>
  );

  const renderActionItems = (item: T, isMobileView: boolean = false) => {
    const actions = typeof rowActions === "function" ? rowActions(item) : rowActions || [];

    return actions.map((action, index) => (
      <Fragment key={`${action.label}-${index}`}>
        {action.separator && index > 0 && (
          <div className="h-px bg-[var(--color-surface-border)] my-1" role="separator" />
        )}
        <button
          type="button"
          onClick={() => {
            setOpenActionId(null);
            setDropdownPos(null);
            setTouchAnchor(null);
            if (typeof action.onClick === "function") action.onClick(item);
          }}
          disabled={action.disabled}
          className={`
            w-full flex items-center gap-3 px-4 py-4 text-sm font-medium rounded-ui transition-colors
            touch-manipulation min-h-[52px]
            ${
              action.disabled
                ? "text-[var(--color-ink-subtle)] cursor-not-allowed"
                : action.variant === "danger"
                  ? "text-[var(--color-danger-text)] hover:bg-[var(--color-danger-bg)] active:bg-[var(--color-danger-bg)]/80"
                  : action.variant === "primary"
                    ? "text-[var(--color-primary)] hover:bg-[var(--color-primary)]/10 active:bg-[var(--color-primary)]/20"
                    : "text-[var(--color-ink)] hover:bg-[var(--color-surface-hover)] active:bg-[var(--color-surface-hover)]/80"
            }
          `}
          role="menuitem"
          aria-disabled={action.disabled}
        >
          {action.icon && <action.icon size={isMobileView ? 20 : 16} className="flex-shrink-0" aria-hidden="true" />}
          <span className="truncate">{action.label}</span>
        </button>
      </Fragment>
    ));
  };

  if (loading) return renderSkeletons();

  const boxed = maxHeight !== "none";

  return (
    <>
      {/* "none" (default): the cards scroll with the page, so a pinned bar
          above them stays put. A height gives the list its own scroll box. */}
      <div
        className={`${boxed ? "overflow-y-auto overflow-x-hidden scroll-smooth" : ""} ${containerClassName}`}
        style={
          boxed
            ? {
                maxHeight: typeof maxHeight === "number" ? `${maxHeight}px` : maxHeight,
                WebkitOverflowScrolling: "touch",
              }
            : undefined
        }
      >
        <div className={`space-y-3 ${compact ? "p-2" : "p-4"} ${data.length === 0 ? "h-full" : ""}`}>
          {data.length === 0
            ? renderEmptyState()
            : data.map((item) => {
                const id = getCardId(item);
                const actions = rowActions && (typeof rowActions === "function" ? rowActions(item) : rowActions);
                const hasActions = actions && actions.length > 0;

                const highlighted = highlightId != null && String(id) === String(highlightId);

                return (
                  <div
                    key={id}
                    data-highlighted={highlighted || undefined}
                    aria-current={highlighted || undefined}
                    ref={highlighted ? scrollIntoViewOnce : undefined}
                    className={`
                  ${highlighted ? "ring-2 ring-primary/60 !border-primary" : ""}
                  rounded-ui
                  ${
                    showGlassEffect
                      ? "bg-[var(--color-surface)]/80 backdrop-blur-xl border border-[var(--color-surface-border)]/70 shadow-[var(--shadow-lg)]"
                      : "bg-[var(--color-surface-hover)]/40 border border-[var(--color-surface-border)]"
                  }
                  hover:border-[var(--color-primary)]/30
                  transition-all shadow-sm
                  ${onCardClick ? "cursor-pointer hover:shadow-md" : ""}
                  ${compact ? "p-3" : "p-4"}
                  ${cardClassName}
                `}
                    onClick={() => handleCardClick(item)}
                    role={onCardClick ? "button" : undefined}
                    tabIndex={onCardClick ? 0 : undefined}
                    onKeyDown={
                      onCardClick
                        ? (e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              handleCardClick(item);
                            }
                          }
                        : undefined
                    }
                  >
                    <div className={`flex items-start justify-between gap-3 ${headerClassName}`}>
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div className="min-w-0 flex-1">{renderCardHeader({ item, onTitleClick: () => {} })}</div>
                      </div>

                      {hasActions && (
                        <div className="relative flex-shrink-0" data-card-actions={id}>
                          <button
                            ref={actionButtonRef}
                            type="button"
                            onClick={(e) => handleToggleActions(e, item)}
                            onTouchStart={(e) => {
                              if (e.touches.length === 1) {
                                touchStartPos.current = {
                                  x: e.touches[0].clientX,
                                  y: e.touches[0].clientY,
                                };
                              }
                            }}
                            onTouchEnd={(e) => {
                              if (touchStartPos.current && e.changedTouches.length === 1) {
                                const dx = Math.abs(e.changedTouches[0].clientX - touchStartPos.current.x);
                                const dy = Math.abs(e.changedTouches[0].clientY - touchStartPos.current.y);
                                if (dx < 10 && dy < 10) {
                                  if (e.cancelable) e.preventDefault();
                                  handleToggleActions(e, item, {
                                    x: touchStartPos.current.x,
                                    y: touchStartPos.current.y,
                                  });
                                }
                              }
                              touchStartPos.current = null;
                            }}
                            className={`
                          w-8 h-8 flex items-center justify-center rounded-ui
                          text-[var(--color-ink-muted)] hover:bg-[var(--color-surface)]
                          transition-all hover:text-[var(--color-ink)]
                          active:scale-95 touch-manipulation
                        `}
                            title="More actions"
                            aria-label="More actions"
                            aria-expanded={openActionId === id}
                            aria-haspopup="true"
                          >
                            <MoreVertical size={compact ? 16 : 18} aria-hidden="true" />
                          </button>
                        </div>
                      )}
                    </div>

                    <div className={`mt-3 ${bodyClassName}`}>{renderCardBody({ item, onTitleClick: () => {} })}</div>

                    {renderCardFooter && (
                      <div className={`mt-3 pt-3 border-t border-[var(--color-surface-border)] ${footerClassName}`}>
                        {renderCardFooter({ item, onTitleClick: () => {} })}
                      </div>
                    )}
                  </div>
                );
              })}
        </div>
      </div>

      {mounted &&
        openActionId !== null &&
        (() => {
          const item = data.find((d) => getCardId(d) === openActionId);
          if (!item) return null;

          const actions = typeof rowActions === "function" ? rowActions(item) : rowActions || [];
          if (actions.length === 0) return null;

          if (isMobile) {
            return (
              <OverlayPortal
                onClose={() => {
                  setOpenActionId(null);
                  setDropdownPos(null);
                  setTouchAnchor(null);
                }}
              >
                <>
                  {/* ✅ Mobile backdrop: stops propagation on BOTH click and touchstart */}
                  <div
                    className="fixed inset-0 z-[9990] bg-scrim/60 animate-in fade-in animate-duration-200"
                    onClick={(e) => {
                      e.stopPropagation();
                      e.preventDefault();
                      setOpenActionId(null);
                      setDropdownPos(null);
                      setTouchAnchor(null);
                    }}
                    onTouchStart={(e) => {
                      e.stopPropagation();
                      e.preventDefault();
                      setOpenActionId(null);
                      setDropdownPos(null);
                      setTouchAnchor(null);
                    }}
                  />

                  <div
                    className="fixed left-0 right-0 z-[9999] bg-[var(--color-surface)] rounded-t-ui border-t border-[var(--color-surface-border)]
                shadow-[0_-20px_60px_color-mix(in_srgb,var(--color-scrim)_30%,transparent)]
                pb-[calc(env(safe-area-inset-bottom,16px)+16px)]"
                    style={{
                      bottom: 0,
                      animation: `sheetUp 350ms cubic-bezier(0.16, 1, 0.3, 1) forwards`,
                      transformOrigin: touchAnchor ? `${touchAnchor.x}px ${touchAnchor.y}px` : "center bottom",
                    }}
                    onClick={(e) => e.stopPropagation()}
                    onTouchStart={(e) => e.stopPropagation()}
                    role="dialog"
                    aria-label="Action menu"
                  >
                    <div className="flex justify-center pt-3 pb-2">
                      <div className="w-12 h-1.5 rounded-full bg-[var(--color-surface-border)] opacity-60" />
                    </div>

                    <div className="flex items-center justify-between px-5 py-3 border-b border-[var(--color-surface-border)]">
                      <span className="text-base font-bold text-[var(--color-ink)]">Quick Actions</span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setOpenActionId(null);
                          setDropdownPos(null);
                          setTouchAnchor(null);
                        }}
                        className="p-2 rounded-full bg-[var(--color-surface-hover)] hover:bg-[var(--color-surface-border)] transition-all active:scale-95"
                        aria-label="Close"
                      >
                        <X size={18} className="text-[var(--color-ink-muted)]" aria-hidden="true" />
                      </button>
                    </div>

                    {renderActionSheetBadge && <div className="px-5 pt-3 pb-1">{renderActionSheetBadge(item)}</div>}

                    <div className="p-3 max-h-[55vh] overflow-y-auto overscroll-contain">
                      {renderActionItems(item, true)}
                    </div>
                  </div>

                  <style>{`
                @keyframes sheetUp {
                  0% { transform: translateY(100%) scale(0.9); opacity: 0.5; }
                  60% { transform: translateY(-5px) scale(1.01); }
                  100% { transform: translateY(0) scale(1); opacity: 1; }
                }
              `}</style>
                </>
              </OverlayPortal>
            );
          }

          if (dropdownPos) {
            return (
              <OverlayPortal
                onClose={() => {
                  setOpenActionId(null);
                  setDropdownPos(null);
                }}
                lockScroll={false}
              >
                <>
                  {/* ✅ Desktop backdrop: stops propagation on click */}
                  <div
                    className="fixed inset-0 z-[9990]"
                    onClick={(e) => {
                      e.stopPropagation();
                      setOpenActionId(null);
                      setDropdownPos(null);
                    }}
                    onTouchStart={(e) => {
                      e.stopPropagation();
                      setOpenActionId(null);
                      setDropdownPos(null);
                    }}
                  />

                  <div
                    ref={dropdownRef}
                    data-dropdown-menu={openActionId}
                    className="fixed z-[9999] min-w-[180px] max-w-[280px] bg-[var(--color-surface)] border border-[var(--color-surface-border)] rounded-ui shadow-[var(--shadow-dropdown)] overflow-hidden animate-in fade-in zoom-in-95 animate-duration-100"
                    style={{
                      top: dropdownPos.top,
                      right: dropdownPos.right,
                      maxHeight: "60vh",
                      overflowY: "auto",
                    }}
                    onClick={(e) => e.stopPropagation()}
                    onTouchStart={(e) => e.stopPropagation()}
                    role="menu"
                    aria-label="Action menu"
                  >
                    {renderActionItems(item, false)}
                  </div>
                </>
              </OverlayPortal>
            );
          }

          return null;
        })()}
    </>
  );
}
