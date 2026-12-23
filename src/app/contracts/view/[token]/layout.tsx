// Keeps this shared contract link current while it is open.
import type { ReactNode } from "react";
import LiveSync from "@/components/live/LiveSync";

export default function SharedContractLayout({ children, params }: { children: ReactNode; params: { token: string } }) {
  return (
    <>
      <LiveSync document="contract" token={params.token} />
      {children}
    </>
  );
}
