// src/app/page.tsx
"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/auth-context";
import { getHomePathForRole } from "@/lib/auth-routing";

export default function RootPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading, user } = useAuth();

  useEffect(() => {
    if (!isLoading) {
      if (isAuthenticated) {
        router.replace(getHomePathForRole(user?.role));
      } else {
        router.replace("/login");
      }
    }
  }, [isAuthenticated, isLoading, router, user?.role]);

  // Show loading spinner while checking auth
  return (
    <div className="min-h-screen flex items-center justify-center bg-surface">
      <div className="w-8 h-8 rounded-full border-2 border-accent-dark border-t-transparent animate-spin" />
    </div>
  );
}
