import { useEffect, useMemo } from "react";
import { abs, PAGES, SITE, STORY_TEMPLATE } from "./site";

/**
 * Client-side head manager.
 *
 * The build step (scripts/prerender.mjs) already bakes the correct <head> into
 * every static HTML file, so crawlers and the first paint get accurate
 * metadata without running JS. This hook keeps that metadata correct when a
 * visitor navigates within the SPA, where the document itself does not reload.
 *
 * It intentionally updates the existing tags (matched by attribute) instead of
 * appending duplicates React Helmet would leave behind on every navigation.
 */

const MANAGED_ATTR = "data-seo-managed";

function ensureMeta(attr, key) {
  const selector = `meta[${attr}="${key}"]:not([data-seo-static])`;
  let el = document.head.querySelector(selector);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    el.setAttribute(MANAGED_ATTR, "");
    document.head.appendChild(el);
  }
  return el;
}

function setMeta(attr, key, content) {
  if (content === null || content === undefined || content === "") {
    const existing = document.head.querySelector(`meta[${attr}="${key}"]`);
    if (existing) existing.remove();
    return;
  }
  ensureMeta(attr, key).setAttribute("content", content);
}

function ensureLink(rel, extraSelector = "") {
  const selector = `link[rel="${rel}"]${extraSelector}:not([data-seo-static])`;
  let el = document.head.querySelector(selector);
  if (!el) {
    el = document.createElement("link");
    el.setAttribute("rel", rel);
    el.setAttribute(MANAGED_ATTR, "");
    document.head.appendChild(el);
  }
  return el;
}

function setJsonLd(data) {
  const id = "seo-jsonld-page";
  let el = document.getElementById(id);
  if (!data || (Array.isArray(data) && data.length === 0)) {
    if (el) el.remove();
    return;
  }
  if (!el) {
    el = document.createElement("script");
    el.type = "application/ld+json";
    el.id = id;
    document.head.appendChild(el);
  }
  el.textContent = JSON.stringify(data);
}

function resolveJsonLd(page) {
  if (!page || !page.jsonLd) return [];
  return typeof page.jsonLd === "function" ? page.jsonLd(SITE.url) : page.jsonLd;
}

/**
 * @param {object|null} page  A PAGES entry (or an ad-hoc object for dynamic
 *                            routes) with: title, description, canonicalPath,
 *                            image, robots, ogType, jsonLd.
 *                            Pass null/undefined to leave the baked head alone.
 */
export function useSeo(page) {
  const hasCanonicalPath = page && page.canonicalPath !== null && page.canonicalPath !== undefined;
  const canonical = hasCanonicalPath ? abs(page.canonicalPath || "/", SITE.url) : null;
  const jsonLd = useMemo(() => resolveJsonLd(page), [page]);
  const jsonLdKey = useMemo(() => JSON.stringify(jsonLd), [jsonLd]);

  useEffect(() => {
    if (!page) return;
    const title = page.title || SITE.name;
    const description = page.description || SITE.defaultDescription;
    const image = page.image || SITE.image;
    const robots = page.robots || "index, follow, max-image-preview:large, max-snippet:-1";

    document.title = title;
    setMeta("name", "description", description);
    setMeta("name", "robots", robots);

    setMeta("property", "og:type", page.ogType || "website");
    setMeta("property", "og:site_name", SITE.name);
    setMeta("property", "og:title", title);
    setMeta("property", "og:description", description);
    setMeta("property", "og:url", canonical);
    setMeta("property", "og:image", image);
    setMeta("property", "og:image:alt", page.imageAlt || SITE.imageAlt);

    setMeta("name", "twitter:card", "summary_large_image");
    setMeta("name", "twitter:title", title);
    setMeta("name", "twitter:description", description);
    setMeta("name", "twitter:image", image);

    if (canonical) {
      const link = ensureLink("canonical");
      link.setAttribute("href", canonical);
    } else {
      // No canonical for this view (404 / dynamic template) — drop any stale one.
      document.head.querySelectorAll('link[rel="canonical"]').forEach((el) => el.remove());
    }

    setJsonLd(jsonLd);
  }, [page, canonical, jsonLd, jsonLdKey]);
}

/** Convenience wrapper for entries in the PAGES registry. */
export function usePageSeo(path, overrides) {
  const page = PAGES[path];
  const merged = useMemo(
    () => (page ? { ...page, canonicalPath: path, ...(overrides || {}) } : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [page, path, overrides?.title, overrides?.description],
  );
  useSeo(merged);
}

export { STORY_TEMPLATE };
