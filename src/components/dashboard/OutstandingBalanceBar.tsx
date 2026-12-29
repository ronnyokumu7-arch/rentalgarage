// src/components/dashboard/OutstandingBalanceBar.tsx
// The platform balance the agency owes, with the way to pay it. One bar for
// phones and computers, in the warning colours only.
"use client";

import Link from "next/link";
import { ArrowUpRight, Money } from "@phosphor-icons/react/ssr";

import { buttonClass } from "@/components/ui/Button";

export default function OutstandingBalanceBar({ amount }: { amount: number }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-ui border border-warning-border bg-warning-bg p-4">
      <div className="flex min-w-0 items-center gap-3">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-ui bg-surface text-warning-text">
          <Money size={16} aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="text-xs font-medium text-ink-muted">Outstanding balance</p>
          <p className="truncate font-display text-base font-bold text-warning-text">KES {amount.toLocaleString()}</p>
        </div>
      </div>
      <Link href="/commission/pay" className={buttonClass({ variant: "secondary", size: "sm" })}>
        Pay now
        <ArrowUpRight size={14} aria-hidden="true" />
      </Link>
    </div>
  );
}
