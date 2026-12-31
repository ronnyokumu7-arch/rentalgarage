// src/lib/link-preview.ts
// The preview card WhatsApp, email and chat apps show for the links an agency
// sends its clients (invoice, contract, quotation, account invite, ID check).
// Written for the client, with the agency's name where we know it, instead of
// Rental Garage's own marketing preview.
//
// Server only (used from the link pages' layouts). The agency name and number
// come from GET /link-preview/{kind}/{token}: read-only, nothing private (no
// client, car or amount, since a preview is seen by anyone the link is forwarded
// to). If the server is slow or the link is dead, the plain wording is used.
import type { Metadata } from "next";
import { headers } from "next/headers";
import { env } from "@/lib/env";
import { siteBrandForHost } from "@/lib/site-brand";

export type LinkPreviewKind = "invoice" | "contract" | "quotation" | "invite" | "vetting";
type LabelledKind = "invoice" | "contract" | "quotation";

const WORDS: Record<LinkPreviewKind, { title: string; text: string }> = {
  invoice: { title: "Invoice", text: "View your invoice and pay securely by M-Pesa, bank or cash." },
  contract: { title: "Rental agreement", text: "Review and sign your car rental agreement online." },
  quotation: { title: "Quote", text: "View your quote and confirm your booking." },
  invite: { title: "Your client account", text: "Set up your client account to book, sign and pay online." },
  vetting: { title: "Verify your details", text: "Add your ID and driving licence securely." },
};

// Long enough for a warm server, short enough that a chat app still gets a preview.
const LABEL_TIMEOUT_MS = 2500;

type Label = { kind: LabelledKind; agency_name: string; number: string };

async function fetchLabel(kind: LabelledKind, token: string): Promise<Label | null> {
  try {
    const res = await fetch(`${env.NEXT_PUBLIC_API_URL}/link-preview/${kind}/${encodeURIComponent(token)}`, {
      signal: AbortSignal.timeout(LABEL_TIMEOUT_MS),
      next: { revalidate: 300 },
    });
    if (!res.ok) return null;
    const data = await res.json();
    const ok =
      ["invoice", "contract", "quotation"].includes(data?.kind) &&
      typeof data?.agency_name === "string" &&
      typeof data?.number === "string";
    return ok ? (data as Label) : null;
  } catch {
    return null;
  }
}

function titleFor(kind: LinkPreviewKind, label: Label | null): string {
  const agency = label?.agency_name.trim();
  if (!label || !agency) return WORDS[kind].title;
  if (kind === "invoice") return `Invoice ${label.number} from ${agency}`;
  if (kind === "contract") return `Rental agreement from ${agency}`;
  return `Quote from ${agency}`;
}

export async function linkPreviewMetadata(kind: LinkPreviewKind, token?: string): Promise<Metadata> {
  const site = siteBrandForHost(headers().get("x-forwarded-host") ?? headers().get("host"));
  const label = token && kind !== "invite" && kind !== "vetting" ? await fetchLabel(kind, token) : null;
  // An invoice link can carry a quotation; the server says which.
  const shown: LinkPreviewKind = label?.kind ?? kind;
  const title = titleFor(shown, label);
  const description = WORDS[shown].text;
  // ?v= : bump it when the pictures change, so WhatsApp and others fetch them again.
  const image = { url: `/link-previews/${site.id}/${shown}.png?v=3`, width: 1200, height: 630, alt: WORDS[shown].title };

  return {
    // The agency's own name stands alone; plain wording keeps the site name after it.
    title: label ? { absolute: title } : title,
    description,
    // Private links: never in search results.
    robots: { index: false, follow: false },
    openGraph: { type: "website", siteName: label?.agency_name || site.name, title, description, images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image.url] },
  };
}
