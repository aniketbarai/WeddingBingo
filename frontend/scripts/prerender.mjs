#!/usr/bin/env node
/**
 * Build-time prerender for the Vite SPA.
 *
 * The app is client-rendered, which means every URL would otherwise ship the
 * exact same <head> (one title, one description, one canonical) — the single
 * biggest SEO problem for a single-page app. This script takes the built
 * dist/index.html template and writes one real HTML file per public route with
 * route-specific title, description, canonical, Open Graph/Twitter tags and
 * JSON-LD, plus:
 *
 *   dist/404.html            -> real 404 for unknown URLs (noindex)
 *   dist/admin/index.html    -> admin shell (noindex)
 *   dist/gallery/story/index.html -> template for dynamic story pages
 *   dist/sitemap.xml         -> static + (optionally) dynamic story URLs
 *   dist/robots.txt          -> generated so its Sitemap host always matches
 *
 * Run automatically by `npm run build` (see package.json).
 *
 * Optional env:
 *   SITE_URL       canonical origin (defaults to src/seo/site.js SITE.url)
 *   SEO_API_BASE   public API origin, e.g. https://weddingbingo-api.onrender.com
 *                  When set, published /gallery/story/<slug> URLs are added to
 *                  the sitemap at build time.
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { PAGES, SITE, SITEMAP_PATHS, STORY_TEMPLATE, abs } from "../src/seo/site.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "..");
const DIST = join(ROOT, "dist");

const BASE = String(process.env.SITE_URL || SITE.url).replace(/\/+$/, "");
const API_BASE = (process.env.SEO_API_BASE || process.env.VITE_API_BASE_URL || "").replace(/\/+$/, "");

const escapeAttr = (value = "") =>
  String(value).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const escapeText = (value = "") =>
  String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const jsonLdScript = (data) =>
  `<script type="application/ld+json" data-seo="page" id="seo-jsonld-page">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>`;

const FONT_HINTS = [
  '<link rel="preconnect" href="https://fonts.googleapis.com" />',
  '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />',
  '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,500;0,600;1,400;1,500;1,600&family=Plus+Jakarta+Sans:wght@300;400;500&display=swap" />',
];

function buildHead({
  title,
  description,
  canonicalPath,
  image,
  imageAlt,
  robots,
  ogType,
  jsonLd,
  preloadImage,
  fonts = false,
}) {
  const canonical = canonicalPath === null ? null : abs(canonicalPath, BASE);
  const ogImage = image || SITE.image;

  // Hints stay per page on purpose: only the homepage uses the brand webfonts,
  // and preloading an image a page never paints would slow that page down.
  const head = [];
  if (fonts) head.push(...FONT_HINTS);
  if (preloadImage) {
    head.push(
      `<link rel="preload" as="image" href="${escapeAttr(preloadImage)}" fetchpriority="high" />`,
    );
  }
  if (head.length) head.push("");

  const tags = [
    ...head,
    `<title>${escapeText(title)}</title>`,
    `<meta name="description" content="${escapeAttr(description)}" />`,
    `<meta name="robots" content="${escapeAttr(robots)}" />`,
  ];

  if (canonical) tags.push(`<link rel="canonical" href="${escapeAttr(canonical)}" />`);

  tags.push(
    `<meta property="og:type" content="${escapeAttr(ogType || "website")}" />`,
    `<meta property="og:site_name" content="${escapeAttr(SITE.name)}" />`,
    `<meta property="og:title" content="${escapeAttr(title)}" />`,
    `<meta property="og:description" content="${escapeAttr(description)}" />`,
  );
  if (canonical) tags.push(`<meta property="og:url" content="${escapeAttr(canonical)}" />`);
  tags.push(
    `<meta property="og:image" content="${escapeAttr(ogImage)}" />`,
    `<meta property="og:image:alt" content="${escapeAttr(imageAlt || SITE.imageAlt)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${escapeAttr(title)}" />`,
    `<meta name="twitter:description" content="${escapeAttr(description)}" />`,
    `<meta name="twitter:image" content="${escapeAttr(ogImage)}" />`,
  );

  const resolvedJsonLd = typeof jsonLd === "function" ? jsonLd(BASE) : jsonLd || [];
  if (resolvedJsonLd.length) tags.push(jsonLdScript(resolvedJsonLd));

  return tags.map((tag) => `    ${tag}`).join("\n");
}

/** Swap the block between the seo markers for a page-specific head. */
function withHead(template, headHtml) {
  const start = template.indexOf("<!--seo:start-->");
  const end = template.indexOf("<!--seo:end-->");
  if (start === -1 || end === -1) {
    throw new Error("index.html is missing the <!--seo:start--> / <!--seo:end--> markers");
  }
  return `${template.slice(0, start)}<!--seo:start-->\n${headHtml}\n    <!--seo:end-->${template.slice(
    end + "<!--seo:end-->".length,
  )}`;
}

async function write(relativePath, contents) {
  const target = join(DIST, relativePath);
  await mkdir(dirname(target), { recursive: true });
  await writeFile(target, contents, "utf8");
}

// <lastmod> is only emitted when it reflects a real content change: the build
// date for static pages would be noise Google learns to ignore. Dynamic story
// pages use the document's own updatedAt.
function urlEntry(loc, lastmod) {
  return lastmod
    ? `  <url><loc>${escapeText(loc)}</loc><lastmod>${lastmod}</lastmod></url>`
    : `  <url><loc>${escapeText(loc)}</loc></url>`;
}

async function fetchStorySlugs() {
  if (!API_BASE) return [];
  try {
    const response = await fetch(`${API_BASE}/api/public/weddings`, {
      signal: AbortSignal.timeout(15000),
      headers: { accept: "application/json" },
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    return (data.items || [])
      .filter((item) => item && item.slug)
      .map((item) => ({ slug: item.slug, lastmod: (item.updatedAt || "").slice(0, 10) || undefined }));
  } catch (error) {
    console.warn(
      `[prerender] Could not load dynamic story slugs from ${API_BASE} (${error.message}).`,
    );
    console.warn("[prerender] Static routes were still written; re-run the build with SEO_API_BASE set to include story pages.");
    return [];
  }
}

async function main() {
  const template = await readFile(join(DIST, "index.html"), "utf8");
  const defaultRobots = "index, follow, max-image-preview:large, max-snippet:-1";

  // 1. One HTML file per registered route.
  let written = 0;
  for (const [path, page] of Object.entries(PAGES)) {
    const head = buildHead({
      title: page.title,
      description: page.description,
      canonicalPath: path,
      image: page.image,
      robots: defaultRobots,
      ogType: page.ogType,
      jsonLd: page.jsonLd,
      preloadImage: page.preloadImage,
      fonts: page.fonts === true,
    });
    const file = path === "/" ? "index.html" : `${path.replace(/^\/+/, "")}.html`;
    await write(file, withHead(template, head));
    written += 1;
  }

  // 2. Dynamic story template (no canonical: the client sets it per slug).
  await write(
    "gallery/story/index.html",
    withHead(
      template,
      buildHead({
        title: STORY_TEMPLATE.title,
        description: STORY_TEMPLATE.description,
        canonicalPath: null,
        robots: defaultRobots,
        ogType: "article",
        jsonLd: STORY_TEMPLATE.jsonLd,
      }),
    ),
  );

  // 3. Admin shell — never indexed.
  await write(
    "admin/index.html",
    withHead(
      template,
      buildHead({
        title: "Admin | Wedding Bingo",
        description: "Private studio administration area.",
        canonicalPath: null,
        robots: "noindex, nofollow, noarchive",
        jsonLd: [],
      }),
    ),
  );

  // 4. Real 404 document — served with a 404 status by the host.
  await write(
    "404.html",
    withHead(
      template,
      buildHead({
        title: "Page not found | Wedding Bingo",
        description:
          "The page you requested does not exist. Browse the gallery, packages and stories instead.",
        canonicalPath: null,
        robots: "noindex, follow",
        jsonLd: [],
      }),
    ),
  );

  // 5. Sitemap: static routes + published couple stories when the API is reachable.
  const stories = await fetchStorySlugs();
  const urls = [
    ...SITEMAP_PATHS.map((path) => urlEntry(abs(path, BASE))),
    ...stories.map((story) => urlEntry(abs(`/gallery/story/${story.slug}`, BASE), story.lastmod)),
  ];
  await write(
    "sitemap.xml",
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join(
      "\n",
    )}\n</urlset>\n`,
  );

  // 6. robots.txt generated from the same origin so the sitemap never drifts.
  await write(
    "robots.txt",
    `# Wedding Bingo — ${BASE}\nUser-agent: *\nAllow: /\n\n# Private studio administration\nDisallow: /admin\nDisallow: /admin/\n\nSitemap: ${BASE}/sitemap.xml\n`,
  );

  console.log(
    `[prerender] Wrote ${written} route files, story template, admin shell, 404, sitemap (${urls.length} URLs) and robots.txt for ${BASE}`,
  );
  if (!API_BASE) {
    console.log("[prerender] SEO_API_BASE not set: sitemap contains static routes only.");
  }
}

main().catch((error) => {
  console.error(`[prerender] Failed: ${error.stack || error.message}`);
  process.exit(1);
});
