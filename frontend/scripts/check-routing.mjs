#!/usr/bin/env node
/**
 * Routing smoke test: serves dist/ with the same rules the production hosts
 * apply (cleanUrls + the rewrites in vercel.json / public/_redirects) and
 * asserts a status code plus the expected <head> markup for every public URL.
 *
 * Run with `npm run check:routing` after a build. It proves three things that
 * are easy to break: clean URLs resolve, dynamic pages are served, and unknown
 * URLs return a real 404 with the noindex 404 document.
 */
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { join, extname } from "node:path";

const DIST = join(process.cwd(), "dist");
const MIME = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".xml": "application/xml", ".txt": "text/plain" };

async function tryFile(rel) {
  try {
    const full = join(DIST, rel);
    const info = await stat(full);
    if (!info.isFile()) return null;
    return { body: await readFile(full), type: MIME[extname(full)] || "application/octet-stream" };
  } catch {
    return null;
  }
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  const path = decodeURIComponent(url.pathname);

  // host rewrites
  if (/^\/gallery\/story\/[^/]+\/?$/.test(path) && path !== "/gallery/story/index.html") {
    const file = await tryFile("gallery/story/index.html");
    res.writeHead(200, { "content-type": "text/html" });
    return res.end(file.body);
  }
  if (path.startsWith("/admin")) {
    const file = await tryFile("admin/index.html");
    res.writeHead(200, { "content-type": "text/html" });
    return res.end(file.body);
  }

  const candidates =
    path === "/"
      ? ["index.html"]
      : [path.replace(/^\//, ""), `${path.replace(/^\//, "")}.html`, `${path.replace(/^\//, "")}/index.html`];

  for (const candidate of candidates) {
    const file = await tryFile(candidate);
    if (file) {
      res.writeHead(200, { "content-type": file.type });
      return res.end(file.body);
    }
  }

  const notFound = await tryFile("404.html");
  res.writeHead(404, { "content-type": "text/html" });
  res.end(notFound ? notFound.body : "not found");
});

await new Promise((resolve) => server.listen(0, "0.0.0.0", resolve));
const { port } = server.address();

const checks = [
  ["/", 200, /Wedding Bingo \| Cinematic Wedding Photography/],
  ["/gallery", 200, /rel="canonical" href="https:\/\/weddingbingoun\.netlify\.app\/gallery"/],
  ["/about", 200, /About Wedding Bingo \| Wedding Photography Studio/],
  ["/packages", 200, /Wedding Photography Packages/],
  ["/wedding", 200, /Wedding Photography \| Wedding Bingo/],
  ["/pre-wedding", 200, /Pre-Wedding Shoots \| Wedding Bingo/],
  ["/films", 200, /Cinematic Wedding Films/],
  ["/contact", 200, /Contact &amp; Book/],
  ["/testimonials", 200, /Couple Testimonials/],
  ["/services/weddingp", 200, /Wedding Photography Services/],
  ["/services/droneCover", 200, /Drone Wedding Photography/],
  ["/gallery/story/some-couple", 200, /Wedding Story \| Wedding Bingo/],
  ["/admin/login", 200, /noindex, nofollow/],
  ["/sitemap.xml", 200, /<urlset/],
  ["/robots.txt", 200, /Sitemap: https:\/\/weddingbingoun\.netlify\.app\/sitemap\.xml/],
  ["/this-page-does-not-exist", 404, /noindex, follow/],
  ["/gallery/another-bad-path", 404, /Page not found/],
];

let failures = 0;
for (const [path, expectedStatus, pattern] of checks) {
  const response = await fetch(`http://127.0.0.1:${port}${path}`);
  const body = await response.text();
  const statusOk = response.status === expectedStatus;
  const bodyOk = pattern.test(body);
  if (!statusOk || !bodyOk) failures += 1;
  console.log(
    `${statusOk && bodyOk ? "ok  " : "FAIL"} ${String(response.status).padEnd(4)} ${path}` +
      (statusOk ? "" : ` (expected ${expectedStatus})`) +
      (bodyOk ? "" : " (expected markup not found)"),
  );
}

server.close();
console.log(failures ? `\n${failures} failures` : "\nAll routing checks passed");
process.exit(failures ? 1 : 0);
