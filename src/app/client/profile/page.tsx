// src/app/client/profile/page.tsx
"use client";

import OwnProfileView from "@/components/client-portal/profile/OwnProfileView";

export default function ClientProfilePage() {
  return (
    <div className="mx-auto max-w-6xl">
      <OwnProfileView />
    </div>
  );
}
