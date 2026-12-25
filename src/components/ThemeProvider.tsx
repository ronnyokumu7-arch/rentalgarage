// src/components/ThemeProvider.tsx
"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { ThemeProvider as NextThemesProvider } from "next-themes";
import { type ThemeProviderProps } from "next-themes";
import { isAlwaysLight } from "@/lib/always-light";

export function ThemeProvider({ children, ...props }: ThemeProviderProps) {
  // Sign-in screens and link pages (invoices, contracts…) are always light: see lib/always-light.
  const forcedTheme = isAlwaysLight(usePathname()) ? "light" : props.forcedTheme;
  return (
    <NextThemesProvider {...props} forcedTheme={forcedTheme}>
      {children}
    </NextThemesProvider>
  );
}
