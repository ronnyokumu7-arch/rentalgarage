// src/app/layout.tsx
export const dynamic = "force-dynamic";

import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import localFont from "next/font/local";
import "./globals.css";
import { AuthProvider } from "@/context/auth-context";
import { Toaster } from "react-hot-toast";
import "@/styles/flatpickr-theme.css";
import Providers from "@/components/Providers";
import ConfirmHost from "@/components/ui/ConfirmHost";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { ThemeProvider } from "@/components/ThemeProvider";
import ThemeColorSync from "@/components/ThemeColorSync";
import { isPlatformSite, siteBrandForHost } from "@/lib/site-brand";
import { SiteBrandProvider } from "@/context/site-brand";

// ── Premium Font Configuration ──────────────────────────────

// 1. Sans-Serif (Primary UI / paragraphs) - Inter for clean readability
const sansFont = localFont({
  src: "./fonts/inter-latin-variable.woff2",
  variable: "--font-sans",
  display: "swap",
  weight: "300 900",
  fallback: [
    "system-ui",
    "-apple-system",
    "BlinkMacSystemFont",
    "Segoe UI",
    "Roboto",
    "Helvetica Neue",
    "Arial",
    "sans-serif",
  ],
});

// 2. Display (Titles, headers — brand identity) - Space Grotesk for premium feel
const displayFont = localFont({
  src: "./fonts/space-grotesk-latin-variable.woff2",
  variable: "--font-display",
  display: "swap",
  weight: "400 700",
  fallback: ["Inter", "system-ui", "sans-serif"],
});

// 3. Monospace (Numbers, IDs, plates, amounts) - JetBrains Mono for tech premium
const monoFont = localFont({
  src: "./fonts/jetbrains-mono-latin-variable.woff2",
  variable: "--font-mono",
  display: "swap",
  weight: "400 700",
  fallback: ["SF Mono", "Menlo", "Monaco", "Consolas", "monospace"],
});

// 4. Wordmark - Figtree Bold, only for an agency's text logo (Royride on app.royride.com,
// components/brand/TextWordmark). Letters and the dotless "ı" only (5.6 KB); not
// preloaded, so pages without the text logo never download it.
const wordmarkFont = localFont({
  src: "./fonts/figtree-wordmark-700.woff2",
  variable: "--font-wordmark",
  display: "swap",
  weight: "700",
  preload: false,
  fallback: ["system-ui", "Segoe UI", "sans-serif"],
});

// 5. Rental Garage logo - its own cut of Outfit (R without the upright stick), only the
// letters of "RentalGarage" (about 3 KB per weight). "block": the logo waits for its font
// instead of flashing a stand-in with an ordinary R.
const rgWordmarkFont = localFont({
  src: [
    { path: "./fonts/rg-wordmark-400.woff2", weight: "400" },
    { path: "./fonts/rg-wordmark-600.woff2", weight: "600" },
  ],
  variable: "--font-wordmark-rg",
  display: "block",
  preload: false,
  fallback: ["system-ui", "Segoe UI", "sans-serif"],
});

// ── Metadata - Premium SEO ────────────────────────────────────
// Chosen per address: app.royride.com previews as Royride Car Hire, every
// other address as Rental Garage (see src/lib/site-brand.ts).
function requestSiteBrand() {
  return siteBrandForHost(headers().get("x-forwarded-host") ?? headers().get("host"));
}

export function generateMetadata(): Metadata {
  const site = requestSiteBrand();
  const isRentalGarage = isPlatformSite(site);
  const images = site.image ? [{ ...site.image, width: 1200, height: 630 }] : undefined;

  return {
    metadataBase: new URL(isRentalGarage ? process.env.NEXT_PUBLIC_APP_URL || site.url : site.url),
    title: {
      template: `%s | ${site.name}`,
      default: site.title,
    },
    description: site.description,
    ...(isRentalGarage && {
      keywords: [
        "car rental management software",
        "vehicle rental management software",
        "car rental software",
        "car hire software",
        "car rental booking system",
        "rental garage",
      ],
    }),
    authors: [{ name: site.name, url: site.url }],
    creator: site.name,
    publisher: site.name,
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-video-preview": -1,
        "max-image-preview": "large",
        "max-snippet": -1,
      },
    },
    openGraph: {
      type: "website",
      locale: "en_US",
      url: site.url,
      siteName: site.name,
      title: site.title,
      description: site.description,
      ...(images && { images }),
    },
    twitter: {
      card: images ? "summary_large_image" : "summary",
      title: site.title,
      description: isRentalGarage
        ? "Book it. Sign it. Get paid. Vehicle rental management software for car rental agencies."
        : site.description,
      ...(images && { images: images.map((image) => image.url) }),
      ...(site.twitterHandle && { creator: site.twitterHandle, site: site.twitterHandle }),
    },
    // Per brand, so app.royride.com never shows Rental Garage's icon.
    icons: {
      icon: [
        { url: site.icons.ico, sizes: "48x48" },
        { url: site.icons.png16, sizes: "16x16", type: "image/png" },
        { url: site.icons.png32, sizes: "32x32", type: "image/png" },
      ],
      apple: [{ url: site.icons.apple, sizes: "180x180", type: "image/png" }],
    },
    manifest: site.icons.manifest,
    alternates: {
      canonical: site.url,
    },
    category: "technology",
  };
}

// ── Viewport Configuration ────────────────────────────────────
// ✅ ThemeColorSync owns the <meta name="theme-color"> tag and drives
// it from the app's resolved theme. Do NOT declare `themeColor` here —
// media-scoped tags will fight the JS-managed tag and the address bar
// will get stuck on the OS-matched color.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  colorScheme: "light dark",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const site = requestSiteBrand();
  return (
    <html
      lang="en"
      suppressHydrationWarning
      // The brand's colours (globals.css): app.royride.com swaps the Midnight navy for Royride Petrol.
      data-site={site.id}
      className={`${sansFont.variable} ${displayFont.variable} ${monoFont.variable} ${wordmarkFont.variable} ${rgWordmarkFont.variable}`}
    >
      <head>
        {/* DNS Prefetch for external resources */}
        <link rel="dns-prefetch" href="https://api.rentalgarage.co.ke" />
        <link rel="dns-prefetch" href="https://images.rentalgarage.co.ke" />
      </head>
      <body
        className={`
        font-sans
        antialiased
        bg-[var(--color-bg)]
        text-[var(--color-ink-primary)]
        selection:bg-[var(--color-primary-muted)]
        selection:text-[var(--color-primary-text)]
        scroll-smooth
        min-h-screen
        transition-colors
        duration-300
      `}
      >
        {/* Skip to main content - Accessibility */}
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-surface focus:text-ink focus:rounded-ui focus:shadow-lg focus:border focus:border-primary"
        >
          Skip to main content
        </a>

        {/* Theme Provider for dark/light/system mode */}
        <ThemeProvider
          attribute="class"
          themes={["light", "dark", "premium"]}
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          {/* ✅ Syncs the address bar color with the app's resolved theme */}
          <ThemeColorSync />

          {/* Vercel Analytics — page views, visitors, devices, referrers */}
          <Analytics />

          {/* Speed Insights — real-user performance metrics */}
          <SpeedInsights />

          {/* Main Providers */}
          <Providers>
            <SiteBrandProvider brand={site}>
              <AuthProvider>
                {/* The app's "are you sure?" dialog (lib/utils/confirmAction) */}
                <ConfirmHost />
                {/* Toast Notifications - Premium Styling */}
                <Toaster
                  position="top-right"
                  // Above every overlay (windows 10000, their dropdowns 11001), so a toast raised
                  // inside an open window isn't dimmed by its backdrop.
                  containerStyle={{ zIndex: 12000 }}
                  toastOptions={{
                    duration: 4000,
                    style: {
                      background: "var(--color-surface)",
                      color: "var(--color-ink-primary)",
                      border: "1px solid var(--color-surface-border)",
                      boxShadow: "var(--shadow-dropdown)",
                      borderRadius: "var(--radius-ui)",
                      padding: "12px 16px",
                      fontFamily: "var(--font-sans)",
                      fontSize: "14px",
                      maxWidth: "380px",
                    },
                    success: {
                      style: {
                        borderColor: "var(--color-success-border)",
                      },
                      iconTheme: {
                        primary: "var(--color-success)",
                        secondary: "var(--color-surface)",
                      },
                    },
                    error: {
                      style: {
                        borderColor: "var(--color-danger-border)",
                      },
                      iconTheme: {
                        primary: "var(--color-danger)",
                        secondary: "var(--color-surface)",
                      },
                    },
                    loading: {
                      style: {
                        borderColor: "var(--color-primary-border)",
                      },
                    },
                  }}
                />

                {/* Main Content - No wrapper <main> here to allow layouts to control their own structure */}
                {children}
              </AuthProvider>
            </SiteBrandProvider>
          </Providers>
        </ThemeProvider>
      </body>
    </html>
  );
}
