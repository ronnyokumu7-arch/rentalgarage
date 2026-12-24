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
  /** The brand's own logo (wide), shown instead of the initials square. */
  logo?: { src: string; width: number; height: number };
  /** Name in the app's top bar, in two tones like the logo. None: the RentalGarage wordmark. */
  appWordmark?: [string, string];
  /** What the sign-in pages show. */
  signIn: SignInBrand;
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
  title: "Rental Garage - Enterprise Fleet Management",
  description:
    "Enterprise-grade vehicle rental and fleet management platform. Streamline operations, boost revenue, and deliver exceptional service.",
  url: "https://rentalgarage.co.ke",
  image: { url: "/og-image.jpg", alt: "Rental Garage - Enterprise Fleet Management" },
  twitterHandle: "@rentalgarage",
  signIn: {
    initials: "RG",
    wordmark: ["Rental", "Garage"],
    tagline: "Enterprise Fleet Management",
    heading: ["Fleet", "Management"],
    headingAccent: "Reimagined",
    intro:
      "The all-in-one platform for modern rental agencies. Streamline operations, boost revenue, and deliver exceptional service.",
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
  logo: { src: "/brand/royride-logo.png", width: 724, height: 248 },
  // Typed, not the logo file: that one has a white background (wrong in dark theme).
  appWordmark: ["roy", "ride"],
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

/** True on Rental Garage's own addresses; false on an agency's own address (white-label). */
export function isPlatformSite(site: SiteBrand): boolean {
  return site.id === RENTAL_GARAGE.id;
}

/** The brand for a request's Host header (port and letter case ignored). */
export function siteBrandForHost(host: string | null | undefined): SiteBrand {
  const key = (host ?? "").trim().toLowerCase().split(":")[0];
  return BY_HOST[key] ?? RENTAL_GARAGE;
}
