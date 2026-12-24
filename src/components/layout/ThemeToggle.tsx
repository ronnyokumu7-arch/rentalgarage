// src/components/layout/ThemeToggle.tsx
"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { Sun, Moon, Monitor, Sparkle } from "@phosphor-icons/react/ssr";
import { userPreferencesApi, type ThemeChoice } from "@/lib/api/user-preferences";

// Click order: System → Light → Dark → Premium → System.
const NEXT: Record<string, string> = { system: "light", light: "dark", dark: "premium", premium: "system" };
const NAME: Record<string, string> = { system: "System", light: "Light", dark: "Dark", premium: "Premium" };

/** saveToAccount: staff only; also stores the choice on the account (Settings → Appearance). */
export default function ThemeToggle({ saveToAccount = false }: { saveToAccount?: boolean }) {
  const { theme, setTheme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const current = theme && NEXT[theme] ? theme : "system";
  const cycleTheme = () => {
    const next = NEXT[current];
    setTheme(next);
    // Best effort: the theme has already changed on this device either way.
    if (saveToAccount) userPreferencesApi.update({ theme: next as ThemeChoice }, { quiet: true }).catch(() => {});
  };

  const Icon = !mounted
    ? Moon
    : current === "system"
      ? Monitor
      : current === "premium"
        ? Sparkle
        : resolvedTheme === "dark"
          ? Sun
          : Moon;

  return (
    <button
      type="button"
      onClick={cycleTheme}
      className="flex w-9 h-9 rounded-ui items-center justify-center text-ink-muted hover:bg-surface-hover hover:text-ink transition-all duration-200 active:scale-95"
      aria-label={`Theme: ${NAME[current]}. Click for ${NAME[NEXT[current]].toLowerCase()}.`}
      title={`Theme: ${theme}`}
    >
      <Icon size={17} weight="light" aria-hidden="true" />
    </button>
  );
}
