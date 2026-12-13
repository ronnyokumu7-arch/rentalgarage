"use client";
import { ReactNode } from "react";

interface FloatingActionBarProps {
  children: ReactNode;
}

export default function FloatingActionBar({ children }: FloatingActionBarProps) {
  return (
    <div
      role="toolbar"
      aria-label="Booking actions"
      className="fixed bottom-[calc(1rem+env(safe-area-inset-bottom))] left-1/2 z-50 flex max-w-[calc(100vw-1rem)] -translate-x-1/2 items-center gap-2 overflow-x-auto rounded-2xl border border-[var(--color-surface-border)]/70 bg-[var(--color-surface)]/95 p-2 shadow-[0_8px_32px_rgba(0,0,0,0.12)] backdrop-blur-xl sm:bottom-6 sm:max-w-[calc(100vw-2rem)] dark:shadow-[0_8px_32px_rgba(0,0,0,0.4)]"
    >
      {children}
    </div>
  );
}
