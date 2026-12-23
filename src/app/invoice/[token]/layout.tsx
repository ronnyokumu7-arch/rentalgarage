// Keeps this shared invoice link current while it is open.
import type { ReactNode } from "react";
import LiveSync from "@/components/live/LiveSync";

export default function SharedInvoiceLayout({ children, params }: { children: ReactNode; params: { token: string } }) {
  return (
    <>
      <LiveSync document="invoice" token={params.token} />
      {children}
    </>
  );
}
