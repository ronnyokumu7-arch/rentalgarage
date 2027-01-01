// src/app/car/[code]/layout.tsx
// The preview chat apps show for a shared car link: "Toyota Prado 2021 ·
// KES 14,500 a day", the agency's name, and the car's cover photo (a small
// 1200×630 JPEG from the server, so WhatsApp and the others accept it).
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { fetchSharedCar, sharedCarPreviewUrl } from "@/lib/api/carShare";
import { previewTitle } from "@/lib/car-share/format";
import { previewImages } from "@/lib/car-share/preview";

// Long enough for a warm server, short enough that a chat app still gets a preview.
const PREVIEW_TIMEOUT_MS = 2500;

export async function generateMetadata({ params }: { params: { code: string } }): Promise<Metadata> {
  // Shared links are for the people they're sent to, not for search results.
  const robots = { index: false, follow: false };
  try {
    const view = await fetchSharedCar(params.code, {
      signal: AbortSignal.timeout(PREVIEW_TIMEOUT_MS),
      next: { revalidate: 300 },
    });
    const title = previewTitle(view);
    const description = `From ${view.agency.name}. See the photos and ask for this car.`;
    const images = previewImages(view.photo_count > 0 ? sharedCarPreviewUrl(params.code) : null, title);
    return {
      title: { absolute: title },
      description,
      robots,
      openGraph: {
        type: "website",
        url: `/car/${params.code}`,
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
    return { title: "Car for hire", description: "See the photos and ask for this car.", robots };
  }
}

export default function SharedCarLayout({ children }: { children: ReactNode }) {
  return children;
}
