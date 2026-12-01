/**
 * Single source of truth for everything SEO related.
 *
 * This file is intentionally plain ESM data + pure functions (no JSX, no
 * browser APIs) so that it can be imported by:
 *   1. the React app (client-side <title>/<meta> updates on navigation)
 *   2. the build-time prerender script (scripts/prerender.mjs), which bakes
 *      the same values into static HTML per route.
 *
 * Keeping one copy avoids the classic SPA problem where the static HTML and
 * the client-rendered head drift apart.
 */
import { faqSchema } from "./faq.js";


// Production origin. Override with VITE_SITE_URL (app) / SITE_URL (build
// script) when the real domain changes — nothing else needs editing.
const envUrl =
  (typeof import.meta !== "undefined" && import.meta.env && import.meta.env.VITE_SITE_URL) || "";

export const SITE_URL = String(envUrl || "https://weddingbingoun.netlify.app").replace(/\/+$/, "");

// Brand / entity details. Only facts that already exist in the codebase.
// Fill in `business` (city, region, phone) once confirmed to activate
// LocalBusiness structured data and Google Business Profile parity.
export const SITE = {
  name: "Wedding Bingo",
  legalName: "Wedding Bingo",
  url: SITE_URL,
  email: "hello@weddingbingo.com",
  instagram: "https://instagram.com/wedding_bingo",
  logo: "/favicon.png",
  image: "https://ik.imagekit.io/weddingbingo/wb_hero.jpg",
  imageAlt: "Pre-wedding couple photographed through a diamond frame on a beach at sunset",
  defaultDescription:
    "Wedding Bingo is a luxury wedding photography and cinematic film studio capturing candid ceremonies, destination celebrations and pre-wedding shoots.",
  business: {
    // TODO(owner): add the studio's real locality to switch on LocalBusiness.
    locality: "",
    region: "",
    country: "",
    postalCode: "",
    streetAddress: "",
    phone: "",
  },
};

/** Absolute URL for an internal path (avoids double slashes). */
export function abs(path = "/", base = SITE.url) {
  const cleanBase = String(base).replace(/\/+$/, "");
  if (!path || path === "/") return `${cleanBase}/`;
  return `${cleanBase}/${String(path).replace(/^\/+/, "")}`;
}

const hasBusinessAddress = Boolean(SITE.business.locality || SITE.business.phone);

/* ------------------------------------------------------------------ */
/* Reusable structured-data fragments                                  */
/* ------------------------------------------------------------------ */

export function organizationSchema(base = SITE.url) {
  const org = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${abs("/", base)}#organization`,
    name: SITE.name,
    url: abs("/", base),
    logo: abs(SITE.logo, base),
    image: SITE.image,
    description: SITE.defaultDescription,
    email: SITE.email,
    sameAs: [SITE.instagram],
    areaServed: "Worldwide",
  };

  if (hasBusinessAddress) {
    org.address = {
      "@type": "PostalAddress",
      ...(SITE.business.streetAddress ? { streetAddress: SITE.business.streetAddress } : {}),
      ...(SITE.business.locality ? { addressLocality: SITE.business.locality } : {}),
      ...(SITE.business.region ? { addressRegion: SITE.business.region } : {}),
      ...(SITE.business.postalCode ? { postalCode: SITE.business.postalCode } : {}),
      ...(SITE.business.country ? { addressCountry: SITE.business.country } : {}),
    };
    if (SITE.business.phone) org.telephone = SITE.business.phone;
    org["@type"] = "ProfessionalService";
  }

  return org;
}

export function websiteSchema(base = SITE.url) {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${abs("/", base)}#website`,
    url: abs("/", base),
    name: SITE.name,
    description: SITE.defaultDescription,
    publisher: { "@id": `${abs("/", base)}#organization` },
  };
}

export function breadcrumbSchema(base, trail) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: trail.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: abs(item.path, base),
    })),
  };
}

export function webPageSchema(base, { path, name, description, type = "WebPage" }) {
  return {
    "@context": "https://schema.org",
    "@type": type,
    "@id": `${abs(path, base)}#webpage`,
    url: abs(path, base),
    name,
    description,
    isPartOf: { "@id": `${abs("/", base)}#website` },
    about: { "@id": `${abs("/", base)}#organization` },
  };
}

function serviceSchema(base, { path, name, description, serviceType }) {
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    "@id": `${abs(path, base)}#service`,
    name,
    serviceType,
    description,
    url: abs(path, base),
    provider: { "@id": `${abs("/", base)}#organization` },
    areaServed: "Worldwide",
  };
}

const HOME_BREADCRUMB = { name: "Home", path: "/" };

/* ------------------------------------------------------------------ */
/* Page registry                                                      */
/* ------------------------------------------------------------------ */
/**
 * Every indexable static page lives here: one unique title, description,
 * keyword focus and JSON-LD payload. Consumed by <Seo /> (client) and
 * scripts/prerender.mjs (build). Add a route in both places and it is
 * covered everywhere (title, canonical, OG/Twitter, sitemap).
 */
export const PAGES = {
  "/": {
    title: "Wedding Bingo | Cinematic Wedding Photography & Films",
    // The homepage is the only route that mounts the brand webfonts and the
    // hero image is its LCP element, so the hints are scoped to it.
    fonts: true,
    preloadImage: SITE.image,
    description:
      "Luxury wedding photography and cinematic wedding films — candid ceremonies, destination celebrations and pre-wedding shoots documented with intent.",
    keywords: ["wedding photography", "cinematic wedding films", "destination wedding photographer"],
    jsonLd: (base) => [
      organizationSchema(base),
      websiteSchema(base),
      webPageSchema(base, {
        path: "/",
        name: SITE.name,
        description: SITE.defaultDescription,
        type: "WebPage",
      }),
      faqSchema(abs("/", base).replace(/\/$/, "")),
    ],
  },

  "/about": {
    title: "About Wedding Bingo | Wedding Photography Studio",
    description:
      "Meet Wedding Bingo, a wedding photography and film studio documenting quiet glances, grand celebrations and timeless love stories across the globe.",
    keywords: ["wedding photography studio", "about wedding bingo"],
    jsonLd: (base) => [
      webPageSchema(base, {
        path: "/about",
        name: "About Wedding Bingo",
        description:
          "The story, philosophy and vision behind Wedding Bingo's wedding photography and films.",
        type: "AboutPage",
      }),
      breadcrumbSchema(base, [HOME_BREADCRUMB, { name: "About", path: "/about" }]),
    ],
  },

  "/packages": {
    title: "Wedding Photography Packages & Pricing | Wedding Bingo",
    description:
      "Bespoke wedding photography, videography and complete coverage collections, plus add-ons like a same-day edit, pre-wedding film and fine-art print box.",
    keywords: ["wedding photography packages", "wedding photography pricing"],
    jsonLd: (base) => [
      webPageSchema(base, {
        path: "/packages",
        name: "Wedding Photography Packages & Pricing",
        description:
          "Photo, video and complete wedding coverage collections with customisable add-ons.",
      }),
      breadcrumbSchema(base, [HOME_BREADCRUMB, { name: "Packages", path: "/packages" }]),
    ],
  },

  "/gallery": {
    title: "Wedding Photo Gallery & Couple Stories | Wedding Bingo",
    preloadImage:
      "https://images.unsplash.com/photo-1645497265284-f2cf176bcb6c?w=600&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8OHx8Y29sbGFnZSUyMGFsYnVtc3xlbnwwfHwwfHx8MA%3D%3D?auto=format&fit=crop&q=80&w=2000",
    description:
      "Browse the Wedding Bingo gallery: wedding photography, pre-wedding portraits and full couple stories, from intimate ceremonies to grand celebrations.",
    keywords: ["wedding photography gallery", "wedding photo album", "couple stories"],
    jsonLd: (base) => [
      webPageSchema(base, {
        path: "/gallery",
        name: "Wedding Photo Gallery & Couple Stories",
        description:
          "A curated gallery of wedding photography, pre-wedding portraits and featured couple stories.",
        type: "CollectionPage",
      }),
      breadcrumbSchema(base, [HOME_BREADCRUMB, { name: "Gallery", path: "/gallery" }]),
    ],
  },

  "/testimonials": {
    title: "Couple Testimonials | Wedding Bingo",
    description:
      "Read what couples say about working with Wedding Bingo — real words from weddings and pre-wedding shoots, in their own voice.",
    keywords: ["wedding photographer testimonials", "wedding bingo reviews"],
    jsonLd: (base) => [
      webPageSchema(base, {
        path: "/testimonials",
        name: "Couple Testimonials",
        description: "Testimonials from couples photographed by Wedding Bingo.",
      }),
      breadcrumbSchema(base, [HOME_BREADCRUMB, { name: "Testimonials", path: "/testimonials" }]),
    ],
  },

  "/contact": {
    title: "Contact & Book | Wedding Bingo Wedding Photography",
    description:
      "Tell us your wedding date and location to check availability and receive a tailored quote from the Wedding Bingo photography and film team.",
    keywords: ["book wedding photographer", "wedding photographer enquiry"],
    jsonLd: (base) => [
      webPageSchema(base, {
        path: "/contact",
        name: "Contact & Book Wedding Bingo",
        description: "Enquire about wedding photography, films and pre-wedding shoot availability.",
        type: "ContactPage",
      }),
      breadcrumbSchema(base, [HOME_BREADCRUMB, { name: "Contact", path: "/contact" }]),
    ],
  },

  "/wedding": {
    title: "Wedding Photography | Wedding Bingo",
    preloadImage:
      "https://images.unsplash.com/photo-1519741497674-611481863552?q=80&w=1600&auto=format&fit=crop",
    description:
      "Full-day wedding photography that documents the whole arc of the day — the nerves, the tears, the laughter and the last dance — as it actually happened.",
    keywords: ["wedding photography", "candid wedding photographer"],
    jsonLd: (base) => [
      serviceSchema(base, {
        path: "/wedding",
        name: "Wedding Photography",
        serviceType: "Wedding photography",
        description:
          "Wedding day coverage documenting the ceremonies, portraits and celebrations as they happen.",
      }),
      webPageSchema(base, {
        path: "/wedding",
        name: "Wedding Photography",
        description: "Wedding day photography stories and gallery.",
      }),
      breadcrumbSchema(base, [HOME_BREADCRUMB, { name: "Wedding", path: "/wedding" }]),
    ],
  },

  "/pre-wedding": {
    title: "Pre-Wedding Shoots | Wedding Bingo",
    preloadImage:
      "https://images.unsplash.com/photo-1509927083803-4bd519298ac4?q=80&w=1600&auto=format&fit=crop",
    description:
      "Intimate, unscripted pre-wedding shoots built around real connection and shot at locations that feel like an extension of your story.",
    keywords: ["pre-wedding shoot", "pre-wedding photography"],
    jsonLd: (base) => [
      serviceSchema(base, {
        path: "/pre-wedding",
        name: "Pre-Wedding Shoots",
        serviceType: "Pre-wedding photography",
        description: "Unscripted pre-wedding photography sessions on location.",
      }),
      webPageSchema(base, {
        path: "/pre-wedding",
        name: "Pre-Wedding Shoots",
        description: "Pre-wedding shoot gallery and session details.",
      }),
      breadcrumbSchema(base, [HOME_BREADCRUMB, { name: "Pre-Wedding", path: "/pre-wedding" }]),
    ],
  },

  "/films": {
    title: "Cinematic Wedding Films & Videography | Wedding Bingo",
    preloadImage:
      "https://images.unsplash.com/photo-1465495976277-4387d4b0b4c6?q=80&w=1600&auto=format&fit=crop",
    description:
      "Documentary-style wedding films: vows, laughter and music edited like a short story, with cinematic wedding videography coverage from start to finish.",
    keywords: ["wedding videography", "cinematic wedding film"],
    jsonLd: (base) => [
      serviceSchema(base, {
        path: "/films",
        name: "Cinematic Wedding Films",
        serviceType: "Wedding videography",
        description: "Documentary-style wedding films and cinematic highlight reels.",
      }),
      webPageSchema(base, {
        path: "/films",
        name: "Cinematic Wedding Films",
        description: "Wedding film reels and videography coverage.",
      }),
      breadcrumbSchema(base, [HOME_BREADCRUMB, { name: "Films", path: "/films" }]),
    ],
  },

  "/services/weddingp": {
    title: "Wedding Photography Services & Packages | Wedding Bingo",
    preloadImage: "https://images.unsplash.com/photo-1519741497674-611481863552?w=1600&q=80",
    description:
      "Full-day wedding photography coverage with candid, bride and groom portraits, and family photographs delivered as high-resolution edited galleries.",
    keywords: ["wedding photographer services", "full day wedding photography"],
    jsonLd: (base) => [
      serviceSchema(base, {
        path: "/services/weddingp",
        name: "Wedding Photography Services",
        serviceType: "Wedding photography",
        description:
          "Full-day wedding coverage, candid and portrait photography, high-resolution delivery.",
      }),
      webPageSchema(base, {
        path: "/services/weddingp",
        name: "Wedding Photography Services",
        description: "Wedding photography service overview and coverage options.",
      }),
      breadcrumbSchema(base, [
        HOME_BREADCRUMB,
        { name: "Wedding Photography", path: "/services/weddingp" },
      ]),
    ],
  },

  "/services/cinematic": {
    title: "Cinematic Wedding Videography | Wedding Bingo",
    preloadImage: "https://images.unsplash.com/photo-1511285560929-80b456fea0bc?w=1800&q=80",
    description:
      "Cinematic wedding videography that teams up with your photography coverage — documentary storytelling, audio of the vows and a highlight film you will rewatch.",
    keywords: ["cinematic wedding videography", "wedding film production"],
    jsonLd: (base) => [
      serviceSchema(base, {
        path: "/services/cinematic",
        name: "Cinematic Wedding Videography",
        serviceType: "Wedding videography",
        description: "Cinematic wedding videography and highlight film production.",
      }),
      webPageSchema(base, {
        path: "/services/cinematic",
        name: "Cinematic Wedding Videography",
        description: "Cinematic wedding videography service overview.",
      }),
      breadcrumbSchema(base, [
        HOME_BREADCRUMB,
        { name: "Cinematic Videography", path: "/services/cinematic" },
      ]),
    ],
  },

  "/services/prewedshoots": {
    title: "Pre-Wedding Photoshoots | Wedding Bingo",
    preloadImage: "https://images.unsplash.com/photo-1519225421980-715cb0215aed?w=1600&q=80",
    description:
      "Editorial pre-wedding photoshoots set against striking landscapes and styled locations, designed around your story rather than a fixed template.",
    keywords: ["pre-wedding photoshoot", "editorial pre-wedding photography"],
    jsonLd: (base) => [
      serviceSchema(base, {
        path: "/services/prewedshoots",
        name: "Pre-Wedding Photoshoots",
        serviceType: "Pre-wedding photography",
        description: "Editorial pre-wedding photoshoots on location.",
      }),
      webPageSchema(base, {
        path: "/services/prewedshoots",
        name: "Pre-Wedding Photoshoots",
        description: "Pre-wedding photoshoot service overview and locations.",
      }),
      breadcrumbSchema(base, [
        HOME_BREADCRUMB,
        { name: "Pre-Wedding Shoots", path: "/services/prewedshoots" },
      ]),
    ],
  },

  "/services/droneCover": {
    title: "Drone Wedding Photography & Aerial Films | Wedding Bingo",
    preloadImage: "https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?w=1600&q=80",
    description:
      "Aerial wedding photography and drone cinematography that places your celebration in its setting, from ceremony reveals to sweeping venue fly-overs.",
    keywords: ["drone wedding photography", "aerial wedding videography"],
    jsonLd: (base) => [
      serviceSchema(base, {
        path: "/services/droneCover",
        name: "Drone Wedding Coverage",
        serviceType: "Aerial wedding photography",
        description: "Drone photography and aerial cinematography for weddings.",
      }),
      webPageSchema(base, {
        path: "/services/droneCover",
        name: "Drone Wedding Coverage",
        description: "Aerial wedding photography and drone film coverage.",
      }),
      breadcrumbSchema(base, [
        HOME_BREADCRUMB,
        { name: "Drone Coverage", path: "/services/droneCover" },
      ]),
    ],
  },
};

/**
 * Template used for /gallery/story/:slug. Per-story titles come from the
 * Wedding document (seoTitle / metaDescription) and are applied at runtime;
 * the baked file only needs sane defaults and no canonical (the client adds
 * the canonical for the exact slug).
 */
export const STORY_TEMPLATE = {
  title: "Wedding Story | Wedding Bingo",
  description:
    "A full wedding story by Wedding Bingo — photography, film and the small moments in between, documented as they happened.",
  jsonLd: () => [],
};

/** Paths that must never be indexed. */
export const NOINDEX_PATHS = ["/admin", "/404"];

/** Paths included in sitemap.xml, in priority order. */
export const SITEMAP_PATHS = [
  "/",
  "/gallery",
  "/packages",
  "/wedding",
  "/pre-wedding",
  "/films",
  "/services/weddingp",
  "/services/cinematic",
  "/services/prewedshoots",
  "/services/droneCover",
  "/about",
  "/testimonials",
  "/contact",
];
