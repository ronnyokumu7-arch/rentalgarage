// The preview chat apps show for this client account invite link (plain wording, no agency details).
import type { ReactNode } from "react";
import { linkPreviewMetadata } from "@/lib/link-preview";

export function generateMetadata() {
  return linkPreviewMetadata("invite");
}

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
