// src/components/settings/AppearanceSettings.tsx
"use client";

import { APP_MESSAGES } from "@/lib/app-messages";
import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import {
  Monitor,
  Sun,
  Moon,
  Sparkle,
  SquaresFour as LayoutGrid,
  TextAlignJustify as AlignJustify,
  Check,
  CircleNotch as Loader2,
} from "@phosphor-icons/react/ssr";
import toast from "@/lib/notifications";
import { userPreferencesApi, type ThemeChoice, type UserPreferences } from "@/lib/api/user-preferences";

const THEMES: { id: ThemeChoice; label: string; icon: typeof Sun }[] = [
  { id: "light", label: "Light", icon: Sun },
  { id: "dark", label: "Dark", icon: Moon },
  { id: "premium", label: "Premium", icon: Sparkle },
  { id: "system", label: "System", icon: Monitor },
];
import { FloatingDock } from "@/components/ui/FloatingDock";

export default function AppearanceSettings() {
  // The theme in use on this device is the source of truth; the account copy just follows it.
  const { theme: currentTheme, setTheme } = useTheme();
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [preferences, setPreferences] = useState<UserPreferences>({
    theme: "system",
    density: "comfortable",
  });

  useEffect(() => {
    const fetchPreferences = async () => {
      try {
        const data = await userPreferencesApi.get();
        setPreferences(data);
        // Not re-applying the saved theme here: it would undo a choice made with the
        // top-bar button on this device.
        applyDensity(data.density);
      } catch (error: any) {
        toast.error(error.response?.data?.detail || APP_MESSAGES.toastFailedToLoadPreferences);
      } finally {
        setIsLoading(false);
      }
    };
    fetchPreferences();
  }, []);

  const applyDensity = (density: "comfortable" | "compact") => {
    document.documentElement.setAttribute("data-density", density);
    try {
      localStorage.setItem("density", density);
    } catch {}
  };

  // Switches at once (same switch as the top-bar button), then saves to the account
  // quietly: the theme has already changed on this device, so a failed save (e.g. a
  // server that doesn't know the theme yet) is not an error for the user.
  const handleThemeChange = async (theme: ThemeChoice) => {
    if (theme === activeTheme) return;
    setTheme(theme);
    setPreferences((prev) => ({ ...prev, theme }));
    toast.success(APP_MESSAGES.toastThemeUpdated);
    setIsSaving(true);
    try {
      await userPreferencesApi.update({ theme }, { quiet: true });
    } catch {
      // Kept on this device; the account copy catches up next time a save works.
    } finally {
      setIsSaving(false);
    }
  };

  const handleDensityChange = async (density: "comfortable" | "compact") => {
    if (density === preferences.density) return;
    setIsSaving(true);
    try {
      await userPreferencesApi.update({ density });
      setPreferences((prev) => ({ ...prev, density }));
      applyDensity(density);
      toast.success(APP_MESSAGES.toastDensityUpdated);
    } catch (error: any) {
      toast.error(error.response?.data?.detail || APP_MESSAGES.toastFailedToUpdateDensity);
    } finally {
      setIsSaving(false);
    }
  };

  const activeTheme = (currentTheme as ThemeChoice | undefined) ?? preferences.theme;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="w-8 h-8 animate-spin text-[var(--color-primary)]" aria-hidden="true" />
      </div>
    );
  }

  return (
    <div className="space-y-4 animate-in fade-in animate-duration-300">
      {/* ─── THEME ─────────────────────────────────────────────── */}
      <div className="bg-[var(--color-surface)] border border-[var(--color-surface-border)] rounded-ui shadow-sm overflow-hidden">
        <div className="px-4 sm:px-5 py-3.5 border-b border-[var(--color-surface-border)]">
          <h3 className="text-sm font-bold text-[var(--color-ink)]">Theme</h3>
          <p className="text-xs text-[var(--color-ink-muted)] mt-0.5">
            Choose how Rental Garage looks across your devices.
          </p>
        </div>

        <div className="p-3 sm:p-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
            {THEMES.map(({ id: t, label, icon: Icon }) => {
              const isActive = activeTheme === t;
              return (
                <button
                  key={t}
                  onClick={() => handleThemeChange(t)}
                  className={`relative flex flex-col items-center gap-2 py-3 px-2 rounded-ui border transition-all active:scale-[0.98] ${
                    isActive
                      ? "border-[var(--color-primary)] bg-[var(--color-primary)]/5"
                      : "border-[var(--color-surface-border)] hover:border-[var(--color-surface-border-strong)] hover:bg-[var(--color-surface-hover)]/40"
                  }`}
                >
                  {isActive && (
                    <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-[var(--color-primary)] text-white flex items-center justify-center">
                      <Check size={10} weight="bold" aria-hidden="true" />
                    </span>
                  )}
                  <div
                    className={`w-9 h-9 rounded-ui flex items-center justify-center transition-colors ${
                      isActive
                        ? "bg-[var(--color-primary)] text-white"
                        : "bg-[var(--color-surface-hover)] text-[var(--color-ink-muted)]"
                    }`}
                  >
                    <Icon size={18} aria-hidden="true" />
                  </div>
                  <span
                    className={`text-xs font-bold ${
                      isActive ? "text-[var(--color-primary-text)]" : "text-[var(--color-ink)]"
                    }`}
                  >
                    {label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* ─── DENSITY ───────────────────────────────────────────── */}
      <div className="bg-[var(--color-surface)] border border-[var(--color-surface-border)] rounded-ui shadow-sm overflow-hidden">
        <div className="px-4 sm:px-5 py-3.5 border-b border-[var(--color-surface-border)]">
          <h3 className="text-sm font-bold text-[var(--color-ink)]">Density</h3>
          <p className="text-xs text-[var(--color-ink-muted)] mt-0.5">Control the spacing and size of UI elements.</p>
        </div>

        <div className="p-3 sm:p-4">
          <div className="grid grid-cols-2 gap-2 sm:gap-3">
            {(["comfortable", "compact"] as const).map((d) => {
              const isActive = preferences.density === d;
              const Icon = d === "comfortable" ? LayoutGrid : AlignJustify;
              const label = d === "comfortable" ? "Comfortable" : "Compact";
              const desc = d === "comfortable" ? "More space, relaxed" : "Denser, more content";
              return (
                <button
                  key={d}
                  onClick={() => handleDensityChange(d)}
                  className={`relative flex items-center gap-3 p-3 rounded-ui border transition-all active:scale-[0.98] ${
                    isActive
                      ? "border-[var(--color-primary)] bg-[var(--color-primary)]/5"
                      : "border-[var(--color-surface-border)] hover:border-[var(--color-surface-border-strong)] hover:bg-[var(--color-surface-hover)]/40"
                  }`}
                >
                  <div
                    className={`w-9 h-9 shrink-0 rounded-ui flex items-center justify-center transition-colors ${
                      isActive
                        ? "bg-[var(--color-primary)] text-white"
                        : "bg-[var(--color-surface-hover)] text-[var(--color-ink-muted)]"
                    }`}
                  >
                    <Icon size={16} aria-hidden="true" />
                  </div>
                  <div className="flex-1 min-w-0 text-left">
                    <p
                      className={`text-xs font-bold truncate ${
                        isActive ? "text-[var(--color-primary-text)]" : "text-[var(--color-ink)]"
                      }`}
                    >
                      {label}
                    </p>
                    <p className="text-2xs text-[var(--color-ink-muted)] truncate mt-0.5">{desc}</p>
                  </div>
                  {isActive && (
                    <span className="shrink-0 w-4 h-4 rounded-full bg-[var(--color-primary)] text-white flex items-center justify-center">
                      <Check size={10} weight="bold" aria-hidden="true" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* ─── Saving indicator ─────────────────────────────────── */}
      {isSaving && (
        <FloatingDock>
          <div
            role="status"
            className="bg-[var(--color-surface)] border border-[var(--color-surface-border)] rounded-ui shadow-lg px-3.5 py-2.5 flex items-center gap-2 animate-in slide-in-from-bottom-2"
          >
            <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--color-primary)]" aria-hidden="true" />
            <span className="text-xs font-semibold text-[var(--color-ink)]">Saving…</span>
          </div>
        </FloatingDock>
      )}
    </div>
  );
}
