#!/usr/bin/env node
/**
 * Case-exact import check.
 *
 * Why this exists: the build broke in production because of
 *
 *     import("gsap/scrollTrigger")   // real file is gsap/ScrollTrigger.js
 *
 * macOS and Windows have case-insensitive filesystems, so that import resolved
 * on a developer machine and the app built fine locally. Linux (GitHub Actions,
 * Vercel, Render) is case-sensitive, so Rollup failed with
 * "failed to resolve import" and every deploy failed while local builds passed.
 *
 * This script walks every import/export specifier in src/ and scripts/ and
 * verifies it resolves with the *exact* on-disk casing, so the same mistake
 * fails immediately with a readable message — locally, in CI, and on Vercel
 * (it runs as part of `npm run build`).
 *
 * No dependencies, no config. Exits 1 and prints a diff-style hint on failure.
 */
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SCAN_DIRS = ["src", "scripts"];
const FILE_RE = /\.(?:[cm]?jsx?)$/;
const SPECIFIER_RE = /(?:^|[^\w$.])(?:import|export)\s+(?:[\s\S]*?\s+from\s+)?["']([^"']+)["']|(?:^|[^\w$.])import\s*\(\s*["']([^"']+)["']\s*\)/g;

/* ------------------------------------------------------------------ files */

function walk(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name === "dist") continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (FILE_RE.test(entry.name)) out.push(full);
  }
  return out;
}

const files = SCAN_DIRS.flatMap((dir) => walk(join(ROOT, dir)));

/* ------------------------------------------------------- case-exact probes */

/** True when `target` exists with exactly this casing on disk. */
function existsExact(target) {
  if (!existsSync(target)) return false;
  const parts = relative(ROOT, target).split(sep).filter(Boolean);
  let current = ROOT;
  for (const part of parts) {
    if (!readdirSync(current).includes(part)) return false;
    current = join(current, part);
  }
  return statSync(target).isFile();
}

/** Return the on-disk sibling that differs only by case (for the hint). */
function caseVariant(target) {
  const dir = dirname(target);
  const base = relative(ROOT, target).split(sep).pop();
  if (!existsSync(dir)) return null;
  const hit = readdirSync(dir).find((name) => name.toLowerCase() === base.toLowerCase());
  return hit ? join(dir, hit) : null;
}

/* ----------------------------------------------------- package resolution */

function packageDir(specifier) {
  const segments = specifier.split("/");
  const name = specifier.startsWith("@") ? segments.slice(0, 2).join("/") : segments[0];
  return { name, subpath: specifier.slice(name.length).replace(/^\/+/, ""), segments };
}

/** Resolve `<specifier>` the way a bundler would, honouring package "exports". */
function resolveBare(specifier) {
  const { name, subpath } = packageDir(specifier);
  const pkgRoot = join(ROOT, "node_modules", ...name.split("/"));
  if (!existsSync(pkgRoot)) {
    return { file: null, reason: `package "${name}" is not installed (run npm install)` };
  }

  let manifest = {};
  try {
    manifest = JSON.parse(readFileSync(join(pkgRoot, "package.json"), "utf8"));
  } catch {
    manifest = {};
  }

  const candidates = [];
  const addCandidates = (base) => {
    candidates.push(base, `${base}.js`, `${base}.mjs`, `${base}.cjs`);
    // Directory + index resolution (legacy packages, e.g. React).
    candidates.push(join(base, "index.js"), join(base, "index.mjs"));
  };

  const exportsField = manifest.exports;
  let mapTarget = null;
  if (exportsField && typeof exportsField === "object") {
    const key = subpath ? `./${subpath}` : ".";
    const entry = exportsField[key] ?? Object.entries(exportsField).find(
      ([pattern]) => pattern.endsWith("/*") && key.startsWith(pattern.slice(0, -1)),
    )?.[1];

    const pick = (value) => {
      if (typeof value === "string") return value;
      if (value && typeof value === "object") return pick(value.import ?? value.default ?? value.require);
      return null;
    };

    if (entry !== undefined) {
      let picked = pick(entry);
      if (picked) {
        // Expand `./*.js` style patterns: <pattern>.* -> <pattern>.<subpath>.
        if (subpath && typeof entry === "object") {
          const patternKey = Object.keys(exportsField).find(
            (k) => k.endsWith("/*") && key.startsWith(k.slice(0, -1)),
          );
          if (patternKey) picked = picked.replace("*", subpath);
        }
        mapTarget = picked;
      }
    } else if (subpath) {
      return {
        file: null,
        reason: `"${specifier}" is not exported by ${name} (see its package.json "exports")`,
      };
    }
  }

  if (mapTarget) addCandidates(join(pkgRoot, mapTarget));
  else if (subpath) addCandidates(join(pkgRoot, subpath));
  else if (manifest.module) addCandidates(join(pkgRoot, manifest.module));
  else if (manifest.main) addCandidates(join(pkgRoot, manifest.main));
  else addCandidates(join(pkgRoot, "index.js"));

  const exact = candidates.find(existsExact);
  if (exact) return { file: exact, reason: null };

  const loose = candidates.find((candidate) => existsSync(candidate));
  return {
    file: null,
    reason: loose
      ? `"${specifier}" resolves to "${relative(ROOT, loose)}" only on a case-insensitive filesystem`
      : `"${specifier}" does not resolve to a file on disk`,
    hint: loose,
  };
}

/** Resolve a relative/absolute specifier with exact casing. */
function resolveRelative(specifier, importer) {
  const base = resolve(dirname(importer), specifier);
  const candidates = [
    base,
    `${base}.js`,
    `${base}.jsx`,
    `${base}.mjs`,
    `${base}.cjs`,
    `${base}.json`,
    join(base, "index.js"),
    join(base, "index.jsx"),
    join(base, "index.mjs"),
  ];

  const exact = candidates.find(existsExact);
  if (exact) return { file: exact, reason: null };

  const loose = candidates.find((candidate) => existsSync(candidate));
  if (loose) {
    const variant = caseVariant(loose);
    return {
      file: null,
      reason: `"${specifier}" only resolves with different casing${
        variant ? ` — did you mean "${relative(ROOT, variant)}"?` : ""
      }`,
    };
  }
  return { file: null, reason: `"${specifier}" does not resolve to a file on disk` };
}

/* ----------------------------------------------------------------- driver */

const problems = [];
for (const file of files) {
  const source = readFileSync(file, "utf8");
  for (const match of source.matchAll(SPECIFIER_RE)) {
    const specifier = match[1] ?? match[2];
    if (!specifier || specifier.startsWith("node:")) continue;

    const result = specifier.startsWith(".") || specifier.startsWith("/")
      ? resolveRelative(specifier, file)
      : resolveBare(specifier);

    if (!result.file) {
      problems.push({
        file: relative(ROOT, file),
        specifier,
        reason: result.reason,
        hint: result.hint ? relative(ROOT, result.hint) : null,
      });
    }
  }
}

if (problems.length) {
  console.error(`\n✗ ${problems.length} import(s) do not resolve with exact casing:\n`);
  for (const { file, specifier, reason, hint } of problems) {
    console.error(`  ${file}`);
    console.error(`    ${specifier}`);
    console.error(`    ${reason}`);
    if (hint) console.error(`    on disk: ${hint}`);
    console.error("");
  }
  console.error(
    "Fix the specifier casing above. Linux builds (CI, Vercel, Render) are case-sensitive,\n" +
      "so an import that works on macOS/Windows can still break every production deploy.\n",
  );
  process.exit(1);
}

console.log(`Import casing OK (${files.length} files scanned).`);
