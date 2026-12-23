// Keeps this shared quotation link current while it is open.
import type { ReactNode } from "react";
import LiveSync from "@/components/live/LiveSync";

export default function SharedQuotationLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: { token: string };
}) {
  return (
    <>
      <LiveSync document="quotation" token={params.token} />
      {children}
    </>
  );
}
