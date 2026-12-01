# Wedding Bingo — technical SEO report

Date: 2026-12-01 · Branch: `arena/e014ec14-weddingbingo`

## 1. Stack and site model

| Item | Value |
| --- | --- |
| Frontend | React 19 + Vite 6, `react-router-dom` v6, Tailwind 3, framer-motion — **client-rendered SPA** |
| Backend | Express + MongoDB (`/api/public/*` read APIs, `/api/admin/*`), ImageKit for media, Render (`render.yaml`) |
| Hosting | Static frontend on Netlify *and* Vercel configs both present; canonical host in code = `https://weddingbingoun.netlify.app` |
| Business type | Wedding photography + cinematic film studio (destination / worldwide coverage) |
| Services | Wedding day photography, cinematic films, pre-wedding shoots, drone coverage, packages |
| Audience | Engaged couples planning a wedding (India + destination), price-sensitive to premium |
| Indexable pages | `/`, `/gallery`, `/gallery/story/:slug`, `/packages`, `/wedding`, `/pre-wedding`, `/films`, `/services/weddingp`, `/services/cinematic`, `/services/prewedshoots`, `/services/droneCover`, `/about`, `/testimonials`, `/contact` |
| Non-indexable | `/admin/*` (login + 15 studio screens), 404 |

## 2. Problems found and fixed

| # | Priority | Problem | Fix |
| --- | --- | --- | --- |
| 1 | High | Every URL served the same `index.html`: one title, one description, one canonical pointing at `/` → all inner pages looked like duplicates of the homepage | `src/seo/site.js` page registry + `scripts/prerender.mjs` writes a real HTML file per route with its own `<title>`, description, canonical, OG/Twitter and JSON-LD |
| 2 | High | No client-side head updates on SPA navigation (`react-helmet-async` installed but never wired — no `HelmetProvider`) | `src/seo/useSeo.js` updates/creates the existing tags in place (no duplicates) on every route change |
| 3 | High | `sitemap.xml` listed `/services`, which is not a route (soft 404), and omitted `/wedding`, `/pre-wedding`, `/films`, `/services/*`, all story pages | Sitemap generated at build time from the same registry; published stories appended from the API when `SEO_API_BASE` is set |
| 4 | High | Unknown URLs returned HTTP 200 (catch-all rewrite to `index.html`) = soft 404s; missing stories also returned 200 | Rewrites limited to `/gallery/story/*` and `/admin/*`; `dist/404.html` (noindex) is served with a real 404 status |
| 5 | High | `/about`, `/packages`, `/testimonials` had **no H1**, no footer, and were fragments of the homepage | `AboutPage` added (H1 + intro + footer); packages/testimonials/contact render their existing section heading as the page H1 and now include the footer |
| 6 | High | 5 `<h1>`s on the homepage (hero, about slides ×2, FAQ block, decorative "Est. 2024" watermark) | Exactly one H1 per page; the rest became `<h2>`/`<p>` with identical styling |
| 7 | Medium | No Open Graph image, no Twitter image, no og:url/og:type per page | Added image, alt, url, type — `summary_large_image` everywhere |
| 8 | Medium | No structured data at all | `Organization`, `WebSite`, `FAQPage` (matches the visible accordion), `Service` on service pages, `CollectionPage`, `AboutPage`, `ContactPage`, `BreadcrumbList`, `CreativeWork` on stories |
| 9 | Medium | `robots.txt` allowed everything except `/admin/` (did not cover `/admin` itself); no noindex on admin/404 | Generated `robots.txt` (both admin paths + sitemap), noindex on the admin shell and 404 |
| 10 | Medium | Google Fonts loaded through `@import` inside a component `<style>` (render-blocking, only after JS mount) | Moved to a `<link>` in the head, home page only (that is the only page that uses those families) |
| 11 | Medium | One 660 kB JS chunk (194 kB gzip) shipped the 15 admin screens and legacy service pages to every visitor | Route-level `React.lazy` for admin + legacy service pages, vendor chunk split; no chunk > 500 kB |
| 12 | Medium | Hero/LCP images not prioritised | `fetchpriority="high"`, `decoding="async"`, per-route `<link rel="preload" as="image">`, preconnect to ImageKit |
| 13 | Medium | Orphan pages: the four `/services/*` pages were linked from nowhere | Linked from a new "Services" list in the footer |
| 14 | Low | `alt="Wedding"`, `alt="Videography"`, `alt="Gallery Hero Background"`, no alt on some hero images | Descriptive alt text everywhere; decorative watermark is no longer a heading |
| 15 | Low | Placeholder-only contact form (no accessible names), viewer close buttons without labels, no skip link / `<main>` landmarks | `aria-label`s, skip link, `<main>` in the page shells |
| 16 | Low | `site.webmanifest` declared no icons | SVG + 512 px PNG icons added |
| 17 | Low | Story pages could not carry their own metadata | Uses the existing `seoTitle` / `metaDescription` fields on the Wedding document, with a fallback built from couple names + location |

### Deliberately not done

- **No Review/AggregateRating markup** — self-published reviews on a business's own site are not eligible for review rich results, and inventing ratings is against the rules.
- **No LocalBusiness schema** — there is no address or phone anywhere in the codebase, and none was invented. Fill in `SITE.business` in `src/seo/site.js` and it switches on automatically.
- **No URLs changed, no redirects needed** — every existing URL keeps working.

## 3. Page metadata

| URL | Main keyword | Title | Meta description | H1 |
| --- | --- | --- | --- | --- |
| `/` | wedding photography / cinematic wedding films | Wedding Bingo \| Cinematic Wedding Photography & Films | Luxury wedding photography and cinematic wedding films — candid ceremonies, destination celebrations and pre-wedding shoots documented with intent. | Capturing Love, *…* |
| `/gallery` | wedding photography gallery | Wedding Photo Gallery & Couple Stories \| Wedding Bingo | Browse the Wedding Bingo gallery: wedding photography, pre-wedding portraits and full couple stories, from intimate ceremonies to grand celebrations. | A Gallery of Love & Laughter |
| `/gallery/story/:slug` | *couple* wedding story | `seoTitle` or “*Couple* · *Location* — Wedding Story \| Wedding Bingo” | `metaDescription` or first 158 chars of the story description | *Couple names* |
| `/packages` | wedding photography packages | Wedding Photography Packages & Pricing \| Wedding Bingo | Bespoke wedding photography, videography and complete coverage collections, plus add-ons like a same-day edit, pre-wedding film and fine-art print box. | Bespoke Collections. |
| `/wedding` | wedding photography | Wedding Photography \| Wedding Bingo | Full-day wedding photography that documents the whole arc of the day — the nerves, the tears, the laughter and the last dance — as it actually happened. | Wedding |
| `/pre-wedding` | pre-wedding shoot | Pre-Wedding Shoots \| Wedding Bingo | Intimate, unscripted pre-wedding shoots built around real connection and shot at locations that feel like an extension of your story. | Pre-Wedding |
| `/films` | cinematic wedding videography | Cinematic Wedding Films & Videography \| Wedding Bingo | Documentary-style wedding films: vows, laughter and music edited like a short story, with cinematic wedding videography coverage from start to finish. | Film |
| `/services/weddingp` | wedding photography services | Wedding Photography Services & Packages \| Wedding Bingo | Full-day wedding photography coverage with candid, bride and groom portraits, and family photographs delivered as high-resolution edited galleries. | Wedding Photography. |
| `/services/cinematic` | cinematic wedding videography | Cinematic Wedding Videography \| Wedding Bingo | Cinematic wedding videography that teams up with your photography coverage — documentary storytelling, audio of the vows and a highlight film you will rewatch. | Cinematic Videography. |
| `/services/prewedshoots` | pre-wedding photoshoot | Pre-Wedding Photoshoots \| Wedding Bingo | Editorial pre-wedding photoshoots set against striking landscapes and styled locations, designed around your story rather than a fixed template. | Love, Unscripted. |
| `/services/droneCover` | drone wedding photography | Drone Wedding Photography & Aerial Films \| Wedding Bingo | Aerial wedding photography and drone cinematography that places your celebration in its setting, from ceremony reveals to sweeping venue fly-overs. | Elevated Perspectives. |
| `/about` | wedding photography studio | About Wedding Bingo \| Wedding Photography Studio | Meet Wedding Bingo, a wedding photography and film studio documenting quiet glances, grand celebrations and timeless love stories across the globe. | About Wedding Bingo |
| `/testimonials` | couple testimonials | Couple Testimonials \| Wedding Bingo | Read what couples say about working with Wedding Bingo — real words from weddings and pre-wedding shoots, in their own voice. | Words from couples. |
| `/contact` | book wedding photographer | Contact & Book \| Wedding Bingo Wedding Photography | Tell us your wedding date and location to check availability and receive a tailored quote from the Wedding Bingo photography and film team. | Reserve Your Legacy. |
| 404 | — | Page not found \| Wedding Bingo | The page you requested does not exist. Browse the gallery, packages and stories instead. | Page not found. (noindex) |
| `/admin/*` | — | Admin \| Wedding Bingo | Private studio administration area. | — (noindex, blocked in robots.txt) |

## 4. Verification

| Check | Command | Result |
| --- | --- | --- |
| Production build | `npm run build` (frontend) | Pass — 13 route files + story template + admin shell + 404 + sitemap (13 URLs) + robots.txt |
| SEO assertions | `npm run check:seo` | 16 passed, 0 warnings, 0 failures |
| Routing/status codes | `npm run check:routing` | 17/17 pass (200s, dynamic story 200, `/admin/login` 200 noindex, unknowns 404) |
| Lint | `npx eslint .` | 25 problems (21 errors, 4 warnings) — identical to the pre-change baseline, no new issues |
| Route render smoke (SSR harness) | temporary script | 14/14 pages render, exactly one H1 each |
| Lighthouse | — | **Not run**: no Chrome/Chromium is available in this environment and browser downloads are blocked |

## 5. Manual tasks

### Before/at launch

1. **Confirm the production domain.** Everything derives from `SITE.url` in `frontend/src/seo/site.js` (currently `https://weddingbingoun.netlify.app`). Set `VITE_SITE_URL` (app) / `SITE_URL` (build) at deploy time for a custom domain; both canonical and sitemap follow.
2. **Add `SEO_API_BASE`** (e.g. `https://weddingbingo-api.onrender.com`) to the frontend build environment so published `/gallery/story/<slug>` URLs are added to the sitemap at build time. Without it the sitemap contains static routes only and story pages are discovered by crawling `/gallery`.
3. **Replace placeholder contact details**: the WhatsApp link `https://wa.me/1234567890`, `hello@weddingbingo.com` and the `$6,500` / `$899` price copy on `/services/*` (the live packages are in ₹). These are visible on the site and in schema.
4. **Fill `SITE.business`** (locality, region, country, phone) in `src/seo/site.js` to publish LocalBusiness/ProfessionalService data, and keep it identical to the Google Business Profile.
5. Check that `https://ik.imagekit.io/weddingbingo/wb_hero.jpg` resolves — it is the OG image and the homepage hero.

### Google Search Console

1. Add the property: **Domain** property for `weddingbingo…` (DNS TXT) or **URL-prefix** if you only control the files (HTML tag/file verification). If you use URL-prefix, put the verification meta tag in `frontend/index.html` (it is copied into every prerendered page).
2. `Sitemaps` → submit `https://<domain>/sitemap.xml`.
3. `URL Inspection` → paste the homepage → **Test live URL** → **Request indexing**. Repeat for `/gallery`, `/packages`, `/wedding`, `/pre-wedding`, `/films`, `/contact`.
4. After ~a week check `Pages` for "Duplicate, Google chose different canonical" or "Soft 404" — any remaining item is usually a story page that did not exist at build time.
5. Optional: `Settings → Crawl stats` to confirm Googlebot fetches HTML (not just `/assets/*`).

### Google Business Profile (only if the studio has a physical/meeting location or a service area)

1. Create/claim the profile at `business.google.com` with the same name, address, phone and website as `SITE.business`.
2. Verify (postcard/phone/video), then set the primary category to *Wedding photographer* and add secondary ones: *Photographer*, *Video production service*, *Wedding service*.
3. Upload 10+ real photos, add the service list (wedding photography, pre-wedding, films, drone) and the real price range.
4. Ask 10–20 past couples for reviews with the direct review link; reply to each. Reviews must be genuine — that is why the site itself carries no review markup.
5. Keep Name/Address/Phone identical across GBP, the site footer and any directory listings (WeddingWire, WedMeGood, Zola, Instagram bio).
