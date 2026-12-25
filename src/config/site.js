/**
 * Global site configuration. Brand name is a placeholder — change it here
 * and it updates everywhere (header, footer, metadata, JSON-LD).
 */
/** The live domain. Canonical URLs, robots.txt, sitemap, Open Graph and JSON-LD all point here. */
const PRODUCTION_URL = "https://www.astrokaalchakra.com";

/**
 * NEXT_PUBLIC_SITE_URL overrides it (e.g. for a staging domain); production builds
 * default to the live domain, local dev to localhost.
 */
const isProd = process.env.NODE_ENV === "production";
const envUrl = process.env.NEXT_PUBLIC_SITE_URL;
// A localhost value copied from .env.example must never reach the live site's canonical URLs / sitemap.
const usableEnvUrl = envUrl && !( isProd && /localhost|127\.0\.0\.1/.test( envUrl ) ) ? envUrl : "";
// The host redirects astrokaalchakra.com → www.astrokaalchakra.com, so the bare domain must never be used as
// the canonical address: canonical URLs, the sitemap and robots.txt would all point at a redirect, and Google
// treats that as a mixed signal (it also keeps sitelinks from showing). Map it to the www address.
const normalizedEnvUrl = usableEnvUrl.replace( /^https?:\/\/astrokaalchakra\.com(?=\/|$)/, PRODUCTION_URL );
// Local dev follows whatever port the server actually started on (3000, 3001, …).
const devUrl = typeof window !== "undefined" ? window.location.origin : `http://localhost:${process.env.PORT || 3000}`;
const siteUrl = ( normalizedEnvUrl || ( isProd ? PRODUCTION_URL : devUrl ) ).replace( /\/$/, "" );

export const siteConfig = {
  name: "Astro Kaal Chakra",
  tagline: "Talk to verified astrologers, anytime",
  description:
    "Chat, call or video with verified Vedic astrologers for love, career, marriage, finance and health. First 3-minute chat free. Daily horoscope, free Kundli, Kundli matching and Panchang.",
  keywords: [
    "Astro Kaal Chakra",
    "astro kaal chakra",
    "astrokaalchakra",
    "Astro Kaal Chakra astrology",
    "online astrologer",
    "talk to astrologer",
    "astrology consultation",
    "free kundli",
    "kundli matching",
    "daily horoscope",
    "Panchang",
    "Vedic astrology",
    "numerology",
    "Jyotish",
  ],
  url: siteUrl,
  supportEmail: "support@astrokaalchakra.com",
  /**
   * Meta (Facebook) Pixels for ad tracking; every event goes to all of them. NEXT_PUBLIC_META_PIXEL_ID
   * (comma-separated) overrides the list, an empty value turns tracking off.
   */
  metaPixelIds: ( process.env.NEXT_PUBLIC_META_PIXEL_ID ?? "1155402417184882,1053427463704674" )
    .split( "," )
    .map( ( id ) => id.trim() )
    .filter( Boolean ),
  /** Customer contact shown in the footer. */
  contact: {
    email: "support@astrokaalchakra.com",
    phone: "+91 92510 64637",
  },
  /** "Chat with us" WhatsApp number (10 digits = Indian number, +91 is added). */
  whatsappNumber: "92510 64637",
  whatsappChatUrl: "https://chat.whatsapp.com/CvXNqmm4JeZAL3yDzdm9I6",
  appLinks: {
    playStore: process.env.NEXT_PUBLIC_PLAY_STORE_URL || "#",
    appStore: process.env.NEXT_PUBLIC_APP_STORE_URL || "#",
  },
  logo: "/images/logo.png",
  ogImage: "/images/og-default.png",
  socialLinks: [
    "https://www.instagram.com/astro_kaal_chakra",
    "https://www.facebook.com/people/Astro-Kaal-Chakra/pfbid02JJwnkfrdA9AkzogrqYjgg3C4THYag79hiFdH4QKmYu9H2nwBVW9jbh5PbhVkynvHl/",
    "https://www.linkedin.com/showcase/astro-kaal-chakra/",
  ],
  /** The company behind the brand: footer credit + Organization `parentOrganization` in JSON-LD. */
  parentCompany: {
    name: "Sparkroot Technologies Private Limited",
    url: "https://www.sparkroot.in",
    linkedin: "https://www.linkedin.com/in/sparkroot-technologies-private-limited-ba3521445/",
  },
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || "",
    bing: process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION || "",
  },
};

export const env = {
  apiUrl: process.env.NEXT_PUBLIC_API_URL || "",
  socketUrl: process.env.NEXT_PUBLIC_SOCKET_URL || "",
  /** When no API URL is configured the app runs on local mock data. */
  useMocks: !process.env.NEXT_PUBLIC_API_URL,
};

export const AUTH_HINT_COOKIE = "logged_in";
