// src/app/catalogue/[code]/layout.tsx
// The preview chat apps show for a catalogue link: "MAWINGU CAR HIRE · 8 cars
// for hire" and the picture made in opengraph-image.tsx.
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { fetchSharedCatalogue } from "@/lib/api/carShare";
import { catalogueSummary } from "@/lib/car-share/format";

const PREVIEW_TIMEOUT_MS = 2500;

export async function generateMetadata({ params }: { params: { code: string } }): Promise<Metadata> {
  const robots = { index: false, follow: false };
  try {
    const view = await fetchSharedCatalogue(params.code, {
      signal: AbortSignal.timeout(PREVIEW_TIMEOUT_MS),
      next: { revalidate: 300 },
    });
    const { title, line } = catalogueSummary(view);
    const description = `${line}. See the photos and ask for a car.`;
    return {
      title: { absolute: title },
      description,
      robots,
      openGraph: { type: "website", siteName: view.agency.name, title, description },
      twitter: { card: "summary_large_image", title, description },
    };
  } catch {
    return { title: "Cars for hire", description: "See the photos and ask for a car.", robots };
  }
}

export default function CatalogueLayout({ children }: { children: ReactNode }) {
  return children;
}
