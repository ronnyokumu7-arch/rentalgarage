// src/components/client/AddClientButton.tsx
"use client";

import { useState, useRef, useEffect } from "react";
import {
  UserPlus,
  User,
  Buildings as Building2,
  CaretDown as ChevronDown,
} from "@phosphor-icons/react/ssr";

interface AddClientButtonProps {
  onClick: () => void;
}

type ClientType = "individual" | "corporate";

const CLIENT_OPTIONS: {
  id: ClientType;
  label: string;
  description: string;
  icon: React.ElementType;
  bg: string;
  iconColor: string;
  disabled?: boolean;
}[] = [
  {
    id: "individual",
    label: "Individual Client",
    description: "Personal client account",
    icon: User,
    bg: "bg-blue-500/10",
    iconColor: "text-blue-500",
  },
  {
    id: "corporate",
    label: "Corporate Client",
    description: "Company / fleet account",
    icon: Building2,
    bg: "bg-purple-500/10",
    iconColor: "text-purple-500",
    disabled: true, // not wired yet — coming soon
  },
];

export default function AddClientButton({ onClick }: AddClientButtonProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [menuOpen]);

  const handleSelect = (opt: (typeof CLIENT_OPTIONS)[number]) => {
    if (opt.disabled) return;
    setMenuOpen(false);
    onClick(); // individual → existing AddClientModal
  };

  return (
    <div className="relative w-full md:w-auto" ref={menuRef}>
      {/* ── Trigger — desktop inline pill ── */}
      <button
        type="button"
        onClick={() => setMenuOpen((v) => !v)}
        className="hidden md:flex h-9 px-4 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white text-sm font-bold items-center justify-center gap-2 transition-all shadow-sm active:scale-[0.98] shrink-0"
        aria-label="Add new client"
        aria-haspopup="true"
        aria-expanded={menuOpen}
      >
        <UserPlus size={16} weight="bold" aria-hidden="true" />
        Add Client
        <ChevronDown
          size={14}
          className={`transition-transform ${menuOpen ? "rotate-180" : ""}`}
          aria-hidden="true"
        />
      </button>

      {/* ── Trigger — mobile full-width ── */}
      <button
        type="button"
        onClick={() => setMenuOpen((v) => !v)}
        className="md:hidden w-full h-10 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white text-sm font-bold flex items-center justify-center gap-1.5 transition-all shadow-sm active:scale-[0.99]"
        aria-label="Add new client"
        aria-haspopup="true"
        aria-expanded={menuOpen}
      >
        <UserPlus size={16} weight="bold" aria-hidden="true" />
        Add Client
        <ChevronDown
          size={14}
          className={`transition-transform ${menuOpen ? "rotate-180" : ""}`}
          aria-hidden="true"
        />
      </button>

      {/* ── Dropdown ── */}
      {menuOpen && (
        <div className="absolute left-0 md:left-auto md:right-0 top-full mt-2 w-full md:w-64 bg-[var(--color-surface)] border border-[var(--color-surface-border)] rounded-xl shadow-lg z-40 animate-in fade-in zoom-in-95 duration-150 overflow-hidden">
          {CLIENT_OPTIONS.map((opt, idx) => {
            const Icon = opt.icon;
            return (
              <div key={opt.id}>
                {idx > 0 && (
                  <div className="border-t border-[var(--color-surface-border)]" />
                )}
                <button
                  type="button"
                  onClick={() => handleSelect(opt)}
                  disabled={opt.disabled}
                  className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-semibold transition-colors text-left ${
                    opt.disabled
                      ? "text-[var(--color-ink-subtle)] cursor-not-allowed opacity-60"
                      : "text-[var(--color-ink)] hover:bg-[var(--color-surface-hover)]"
                  }`}
                >
                  <div
                    className={`w-8 h-8 rounded-lg ${opt.bg} ${opt.iconColor} flex items-center justify-center flex-shrink-0 ${
                      opt.disabled ? "opacity-50" : ""
                    }`}
                  >
                    <Icon size={16} aria-hidden="true" />
                  </div>
                  <div className="text-left min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm">{opt.label}</span>
                      {opt.disabled && (
                        <span className="text-[9px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded bg-[var(--color-surface-hover)] text-[var(--color-ink-subtle)]">
                          Coming soon
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] text-[var(--color-ink-muted)] font-normal">
                      {opt.description}
                    </div>
                  </div>
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
