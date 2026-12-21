// src/components/partner/layout/PartnerBrand.tsx
import Link from "next/link";

export default function PartnerBrand() {
  return (
    <Link href="/partner/dashboard" className="flex items-center gap-2">
      <div className="w-8 h-8 rounded-lg bg-gradient-brand flex items-center justify-center">
        <span className="text-on-brand font-bold text-sm">RG</span>
      </div>
      <div className="leading-tight">
        <span className="block font-display font-bold text-lg text-ink-primary tracking-tight">Rental Garage</span>
        <span className="block text-[10px] font-semibold uppercase tracking-wider text-primary">Partner</span>
      </div>
    </Link>
  );
}
