// src/lib/site-brand.ts
// Which brand a visitor sees, chosen from the address they opened.
// app.royride.com is Royride Car Hire's own address: its link previews and
// browser tab show only Royride. Every other address shows Rental Garage.

export interface SiteBrand {
  /** Fixed key. Compare brands by this, never by object (the brand is copied from server to browser). */
  id: "rental-garage" | "royride";
  /** Short name, used after page titles ("Invoice | Royride Car Hire"). */
  name: string;
  /** Title when a page has none of its own, and in link previews. */
  title: string;
  description: string;
  /** The address links to this site should point at. */
  url: string;
  /** Preview image (1200×630), or none: a missing image beats the wrong brand. */
  image?: { url: string; alt: string };
  /** X (Twitter) handle, if the brand has one. */
  twitterHandle?: string;
  /** A typed logo (components/brand/TextWordmark): the name in two parts, the second in the
   *  brand colour. Shown wherever the logo appears when the brand has no logo art. */
  textLogo?: [string, string];
  /** The brand's own logo art in light/dark versions (components/brand/BrandArt). */
  art?: { wordmark: ThemedArt; mark: ThemedArt };
  /** Browser tab, home-screen and install icons (files in /public). */
  icons: SiteIcons;
  /** What the sign-in pages show. */
  signIn: SignInBrand;
}

/** One logo, see-through, in two versions: dark letters (light surfaces) and light letters (dark surfaces). */
export interface ThemedArt {
  onLight: string;
  onDark: string;
  /** Optional version for the Premium theme only (used in its place of onDark). */
  onPremium?: string;
  width: number;
  height: number;
}

export interface SiteIcons {
  ico: string;
  png16: string;
  png32: string;
  /** 180×180, no transparency (iOS rounds the corners itself). */
  apple: string;
  manifest: string;
}

export interface SignInBrand {
  /** Letters in the logo square. */
  initials: string;
  /** The name in two parts: the second part is drawn in the brand colour. */
  wordmark: [string, string];
  /** Small capitals under the name. */
  tagline: string;
  /** Big heading lines, then the shimmering last word. */
  heading: [string, string];
  headingAccent: string;
  intro: string;
  /** Platform badges and stats: Rental Garage's own marketing, never on an agency's address. */
  showPlatformProof: boolean;
  /** Name in the footer: "© 2026 <name>. All rights reserved." */
  copyrightName: string;
  /** "Don't have an account? Get started" makes a new agency: Rental Garage's address only. */
  allowAgencySignUp: boolean;
}

export const RENTAL_GARAGE: SiteBrand = {
  id: "rental-garage",
  name: "Rental Garage",
  title: "Rental Garage — Car Rental Management Software",
  description:
    "Vehicle rental management software for car rental and car hire agencies. Bookings, e-signed contracts, invoices and M-Pesa payments in one place.",
  url: "https://rentalgarage.co.ke",
  // Full address: page links point at rentalgarage.co.ke (the landing site, a separate
  // project), but the picture lives in this app.
  image: {
    url: "https://app.rentalgarage.co.ke/og-image.png?v=2",
    alt: "Rental Garage: vehicle rental management software for car rental agencies",
  },
  // The official logos. The emails use wordmark-on-dark.png too (backend app/core/brand.py).
  art: {
    wordmark: {
      onLight: "/brand/rental-garage/wordmark-on-light.png",
      onDark: "/brand/rental-garage/wordmark-on-dark.png",
      // Premium: white "Rental", near-black "Garage" over the purple glow.
      onPremium: "/brand/rental-garage/wordmark-on-premium.png",
      width: 824,
      height: 128,
    },
    mark: {
      onLight: "/brand/rental-garage/mark-on-light.png",
      onDark: "/brand/rental-garage/mark-on-dark.png",
      width: 412,
      height: 256,
    },
  },
  icons: {
    ico: "/favicon.ico",
    png16: "/favicon-16x16.png",
    png32: "/favicon-32x32.png",
    apple: "/apple-touch-icon.png",
    manifest: "/site.webmanifest",
  },
  twitterHandle: "@rentalgarage",
  signIn: {
    initials: "RG",
    wordmark: ["Rental", "Garage"],
    tagline: "Vehicle Rental Management",
    heading: ["Book it.", "Sign it."],
    // The sign-in page adds the full stop after the accent.
    headingAccent: "Get paid",
    intro:
      "Vehicle rental management software for car rental agencies. Bookings, e-signed contracts, invoices and M-Pesa payments in one place.",
    showPlatformProof: true,
    copyrightName: "Rental Garage",
    allowAgencySignUp: true,
  },
};

export const ROYRIDE: SiteBrand = {
  id: "royride",
  name: "Royride Car Hire",
  title: "Royride Car Hire",
  description: "Book, sign and pay for your Royride car hire online.",
  url: "https://app.royride.com",
  image: { url: "/brand/royride-og.png", alt: "Royride Car Hire" },
  // Typed like royride.com's own logo (grey "roy", blue "ride", the ring over the i),
  // so it is sharp and right in every theme. The old logo file had a white background.
  textLogo: ["roy", "ride"],
  // The blue "ri" and ring from Royride's own logo.
  icons: {
    ico: "/brand/royride/favicon.ico",
    png16: "/brand/royride/favicon-16x16.png",
    png32: "/brand/royride/favicon-32x32.png",
    apple: "/brand/royride/apple-touch-icon.png",
    manifest: "/brand/royride/site.webmanifest",
  },
  signIn: {
    initials: "R",
    wordmark: ["Roy", "ride"],
    tagline: "Car Hire",
    heading: ["Welcome to", "Royride"],
    headingAccent: "Car Hire",
    intro: "Sign in to manage bookings, contracts and payments for Royride Car Hire.",
    showPlatformProof: false,
    copyrightName: "Royride Car Hire",
    allowAgencySignUp: false,
  },
};

const BY_HOST: Record<string, SiteBrand> = {
  "app.royride.com": ROYRIDE,
};

/** True when the brand has a logo to show (art or a text logo), not just initials and a name. */
export function hasWordmark(site: SiteBrand): boolean {
  return Boolean(site.art || site.textLogo);
}

/** True on Rental Garage's own addresses; false on an agency's own address (white-label). */
export function isPlatformSite(site: SiteBrand): boolean {
  return site.id === RENTAL_GARAGE.id;
}

/** The brand for a request's Host header (port and letter case ignored). */
export function siteBrandForHost(host: string | null | undefined): SiteBrand {
  const key = (host ?? "").trim().toLowerCase().split(":")[0];
  return BY_HOST[key] ?? RENTAL_GARAGE;
}
