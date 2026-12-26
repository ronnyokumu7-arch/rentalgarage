// Keeps this shared contract link current while it is open.
import type { ReactNode } from "react";
import { linkPreviewMetadata } from "@/lib/link-preview";
import LiveSync from "@/components/live/LiveSync";

// The preview chat apps show for this link: the agency's name and the document number.
export function generateMetadata({ params }: { params: { token: string } }) {
  return linkPreviewMetadata("contract", params.token);
}

export default function SharedContractLayout({ children, params }: { children: ReactNode; params: { token: string } }) {
  return (
    <>
      <LiveSync document="contract" token={params.token} />
      {children}
    </>
  );
}
