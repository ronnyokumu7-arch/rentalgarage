// src/components/partner/shared/PortalPageHeader.tsx
// Title block for portal pages after the overview, built on the shared page header.
import type { ReactNode } from "react";
import PageHeader from "@/components/ui/PageHeader";

export default function PortalPageHeader({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children?: ReactNode;
}) {
  return (
    <PageHeader title={title} subtitle={description}>
      {children}
    </PageHeader>
  );
}
