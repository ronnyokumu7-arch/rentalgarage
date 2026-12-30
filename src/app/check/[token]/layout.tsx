// The public agreement check page: never listed by search engines.
import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Agreement check",
  description: "Check that a rental agreement is genuine and still valid.",
  robots: { index: false, follow: false },
};

export default function ContractCheckLayout({ children }: { children: ReactNode }) {
  return children;
}
