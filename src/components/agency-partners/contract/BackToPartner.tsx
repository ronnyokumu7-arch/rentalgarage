// src/components/agency-partners/contract/BackToPartner.tsx
// The way back from a contract page to the partner.
import Link from "next/link";
import { ArrowLeft } from "@phosphor-icons/react";

export default function BackToPartner({ href, name }: { href: string; name: string }) {
  return (
    <Link
      href={href}
      className="group inline-flex items-center gap-2 text-sm font-semibold text-ink-muted transition-colors hover:text-primary"
    >
      <ArrowLeft
        size={16}
        weight="bold"
        aria-hidden="true"
        className="transition-transform group-hover:-translate-x-0.5"
      />
      {name}
    </Link>
  );
}
