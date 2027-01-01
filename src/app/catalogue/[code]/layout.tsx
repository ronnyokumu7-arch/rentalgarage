// src/app/catalogue/[code]/layout.tsx
// The preview chat apps show for a catalogue link: "MAWINGU CAR HIRE · 8 cars
// for hire" and up to three cover photos side by side (a small 1200×630 JPEG
// from the server, so WhatsApp and the others accept it).
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { cataloguePreviewUrl, fetchSharedCatalogue } from "@/lib/api/carShare";
import { catalogueSummary } from "@/lib/car-share/format";
import { previewImages } from "@/lib/car-share/preview";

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
    const hasPhoto = view.cars.some((car) => car.photo_count > 0);
    const images = previewImages(hasPhoto ? cataloguePreviewUrl(params.code) : null, title);
    return {
      title: { absolute: title },
      description,
      robots,
      openGraph: {
        type: "website",
        url: `/catalogue/${params.code}`,
        siteName: view.agency.name,
        title,
        description,
        ...(images && { images: images.og }),
      },
      twitter: {
        card: images ? "summary_large_image" : "summary",
        title,
        description,
        ...(images && { images: images.twitter }),
      },
    };
  } catch {
    return { title: "Cars for hire", description: "See the photos and ask for a car.", robots };
  }
}

export default function CatalogueLayout({ children }: { children: ReactNode }) {
  return children;
}
