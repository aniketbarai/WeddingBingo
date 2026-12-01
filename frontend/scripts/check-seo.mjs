#!/usr/bin/env node
/**
 * SEO smoke test for the built site. Run with `npm run check:seo` after a build.
 *
 * Verifies the things that silently break in SPAs: duplicate/missing titles,
 * missing canonicals, tags that exist twice, broken or unparsable JSON-LD,
 * sitemap URLs with no page behind them, robots rules and noindex hygiene.
 */
import { readFile, stat } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { PAGES, SITE, SITEMAP_PATHS, abs } from "../src/seo/site.js";
import { NAV_LINKS } from "../src/config/navigation.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const DIST = resolve(__dirname, "..", "dist");
const BASE = String(process.env.SITE_URL || SITE.url).replace(/\/+$/, "");

const failures = [];
const warnings = [];
const passes = [];

const fail = (message) => failures.push(message);
const warn = (message) => warnings.push(message);
const pass = (message) => passes.push(message);

const readDist = (file) => readFile(join(DIST, file), "utf8");

const count = (html, pattern) => (html.match(pattern) || []).length;

// Titles/descriptions are HTML-escaped in the generated files (&amp; etc.),
// so decode before comparing them with the plain strings in the registry.
const decodeEntities = (value = "") =>
  value
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
const firstMatch = (html, pattern) => {
  const match = html.match(pattern);
  return match ? match[1] : null;
};

const fileForPath = (path) => (path === "/" ? "index.html" : `${path.replace(/^\/+/, "")}.html`);

function parseJsonLd(html, file) {
  const blocks = [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)];
  for (const [, raw] of blocks) {
    try {
      JSON.parse(raw);
    } catch (error) {
      fail(`${file}: invalid JSON-LD (${error.message})`);
    }
  }
  return blocks.length;
}

async function main() {
  await stat(DIST).catch(() => {
    throw new Error("dist/ not found — run `npm run build` first.");
  });

  const titles = new Map();
  const descriptions = new Map();
  const canonicals = new Map();

  for (const [path, page] of Object.entries(PAGES)) {
    const file = fileForPath(path);
    let html;
    try {
      html = await readDist(file);
    } catch {
      fail(`${file}: missing (route ${path} would 404)`);
      continue;
    }

    const title = decodeEntities(firstMatch(html, /<title>([^<]*)<\/title>/) || "");
    const description = decodeEntities(
      firstMatch(html, /<meta name="description" content="([^"]*)"/) || "",
    );
    const canonical = firstMatch(html, /<link rel="canonical" href="([^"]*)"/);

    if (!title) fail(`${file}: no <title>`);
    if (!description) fail(`${file}: no meta description`);
    if (!canonical) fail(`${file}: no canonical`);
    if (count(html, /<title>/g) !== 1) fail(`${file}: expected exactly one <title>`);
    if (count(html, /name="description"/g) !== 1) fail(`${file}: duplicate meta description`);
    if (count(html, /rel="canonical"/g) > 1) fail(`${file}: duplicate canonical`);

    const expectedCanonical = abs(path, BASE);
    if (canonical && canonical !== expectedCanonical) {
      fail(`${file}: canonical is ${canonical}, expected ${expectedCanonical}`);
    }
    if (title && title.length > 65) warn(`${file}: title is ${title.length} chars (aim < 60)`);
    if (description && (description.length < 70 || description.length > 165)) {
      warn(`${file}: meta description is ${description.length} chars (aim 70–160)`);
    }
    if (title && title !== page.title) warn(`${file}: title differs from the registry`);

    if (title) titles.set(title, [...(titles.get(title) || []), file]);
    if (description) descriptions.set(description, [...(descriptions.get(description) || []), file]);
    if (canonical) canonicals.set(canonical, [...(canonicals.get(canonical) || []), file]);

    for (const required of ["og:title", "og:description", "og:image", "og:url", "twitter:card"]) {
      if (!html.includes(`"${required}"`)) fail(`${file}: missing ${required}`);
    }

    const blocks = parseJsonLd(html, file);
    if (path === "/" && blocks === 0) fail(`${file}: no JSON-LD on the homepage`);
    // Google renders 404s/noindex fine without schema; other pages should have it.
    if (path !== "/" && blocks === 0) warn(`${file}: no JSON-LD`);

    if (/content="noindex/.test(html)) fail(`${file}: is noindex but is in the sitemap map`);
    pass(`${file}: title/description/canonical/OG/JSON-LD present`);
  }

  for (const [title, files] of titles) {
    if (files.length > 1) fail(`duplicate title "${title}" in ${files.join(", ")}`);
  }
  for (const [description, files] of descriptions) {
    if (files.length > 1) fail(`duplicate meta description in ${files.join(", ")}`);
  }
  for (const [canonical, files] of canonicals) {
    if (files.length > 1) fail(`duplicate canonical ${canonical} in ${files.join(", ")}`);
  }

  // Dynamic + utility documents
  for (const file of ["gallery/story/index.html", "admin/index.html", "404.html"]) {
    try {
      const html = await readDist(file);
      if (!/content="noindex/.test(html) && file !== "gallery/story/index.html") {
        fail(`${file}: should be noindex`);
      }
      if (count(html, /<meta name="robots"/g) !== 1) fail(`${file}: expected exactly one robots meta`);
      parseJsonLd(html, file);
    } catch {
      fail(`${file}: missing`);
    }
  }

  // robots.txt
  try {
    const robots = await readDist("robots.txt");
    if (!robots.includes(`${BASE}/sitemap.xml`)) fail("robots.txt: sitemap URL missing or wrong host");
    if (!/Disallow: \/admin/.test(robots)) fail("robots.txt: /admin is not disallowed");
    if (!/User-agent: \*/.test(robots)) fail("robots.txt: no wildcard user-agent group");
    pass("robots.txt: sitemap + admin rules present");
  } catch {
    fail("robots.txt: missing");
  }

  // sitemap.xml
  try {
    const sitemap = await readDist("sitemap.xml");
    if (!sitemap.startsWith("<?xml")) fail("sitemap.xml: missing XML declaration");
    const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    if (locs.length !== new Set(locs).size) fail("sitemap.xml: duplicate <loc> entries");
    for (const loc of locs) {
      if (!loc.startsWith(BASE)) fail(`sitemap.xml: ${loc} is off-origin (expected ${BASE})`);
      const path = loc.slice(BASE.length) || "/";
      if (path.startsWith("/gallery/story/")) continue; // dynamic, rendered on demand
      if (!SITEMAP_PATHS.includes(path)) fail(`sitemap.xml: ${path} is not a registered route`);
      try {
        await stat(join(DIST, fileForPath(path)));
      } catch {
        fail(`sitemap.xml: ${path} has no built HTML file`);
      }
    }
    pass(`sitemap.xml: ${locs.length} URLs, all resolvable`);
  } catch {
    fail("sitemap.xml: missing");
  }

  // Internal links that must resolve: primary nav + the footer service links,
  // which are the only entry points to some of the standalone service pages.
  const linkedPaths = new Set([
    ...NAV_LINKS.map((item) => item.link),
    "/wedding",
    "/pre-wedding",
    "/films",
    "/services/weddingp",
    "/services/cinematic",
    "/services/prewedshoots",
    "/services/droneCover",
  ]);
  for (const path of linkedPaths) {
    if (!PAGES[path]) {
      fail(`internal link ${path} has no registered page (would be a dead link)`);
      continue;
    }
    try {
      await stat(join(DIST, fileForPath(path)));
    } catch {
      fail(`internal link ${path} points at a page that was not built`);
    }
  }
  pass(`${linkedPaths.size} internal link targets resolve to built pages`);

  console.log(`\nSEO check — ${BASE}`);
  console.log("─".repeat(60));
  for (const message of passes) console.log(`  ok    ${message}`);
  for (const message of warnings) console.log(`  warn  ${message}`);
  for (const message of failures) console.log(`  FAIL  ${message}`);
  console.log("─".repeat(60));
  console.log(`${passes.length} passed, ${warnings.length} warnings, ${failures.length} failures\n`);

  if (failures.length) process.exit(1);
}

main().catch((error) => {
  console.error(error.stack || error.message);
  process.exit(1);
});
