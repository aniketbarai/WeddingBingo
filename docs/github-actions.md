# GitHub Actions — CI/CD, Backups & Uptime Monitoring

This document describes the three workflows in [`.github/workflows/`](../.github/workflows/),
the secrets/variables they need, how to set everything up, how to test each workflow
manually, and how to troubleshoot common failures.

## Detected architecture

| Area | Detected value |
|---|---|
| Repo layout | Monorepo: `frontend/` + `backend/` (root `package.json` only orchestrates) |
| Frontend | React 19 + Vite 6, ESLint 9, npm. Scripts: `lint`, `build` (vite + prerender), `check:seo`, `check:routing` |
| Backend | Express 5 + Mongoose 9, ESM (`"type": "module"`), npm. Scripts: `start`, `dev` (no lint/test scripts) |
| Database | MongoDB Atlas (`mongodb+srv://…`, via `MONGODB_URI` / legacy `MONGO_URI`) |
| Backend hosting | Render (`render.yaml`, service `weddingbingo-api`, health check `/health`) |
| Frontend hosting | Vercel (`vercel.json`); live URL is `https://weddingbingoun.netlify.app` |
| Node.js | 22 LTS (pinned in workflows + `.nvmrc`; matches local v22) |
| Health endpoint | `GET /health` already exists in `backend/app.js` → `200 {"status":"ok","service":"weddingbingo-api","timestamp":…}`. **No code change was needed.** |

## Workflows at a glance

| Workflow | File | Triggers |
|---|---|---|
| Database Backup | `backup.yml` | Daily 02:00 UTC + manual (`workflow_dispatch`) |
| CI | `ci.yml` | Push/PR to `main` + manual |
| Uptime Monitoring | `uptime.yml` | Every 15 min + manual |

All workflows use least-privilege permissions (`permissions: contents: read`),
pinned action versions (`actions/checkout@v4`, `actions/setup-node@v4`,
`actions/upload-artifact@v4`), and `persist-credentials: false` on checkout.

---

## 1. Required secrets & variables

Go to **Settings → Secrets and variables → Actions** in the GitHub repo.

### Secrets (required)

| Secret | Used by | Value |
|---|---|---|
| `MONGODB_URI` | `backup.yml` | Your MongoDB Atlas connection string (`mongodb+srv://user:pass@cluster…/weddingbingo`). If your backend uses the legacy name `MONGO_URI`, set `MONGODB_URI` to the same value. |

### Secrets (optional — only for GitHub-Actions-driven deploys)

By default, Vercel/Render auto-deploy on push to `main` and the CI workflow only
validates. Set these **only** if you want GitHub Actions to deploy instead
(disable auto-deploy in Vercel/Render first to avoid double deploys).

| Secret | Used by | Value |
|---|---|---|
| `RENDER_DEPLOY_HOOK_URL` | `ci.yml` (backend) | Render → service → *Deploy Hook* URL (contains a token; never commit it) |
| `VERCEL_TOKEN` | `ci.yml` (frontend) | Vercel → Settings → Tokens |
| `VERCEL_ORG_ID` | `ci.yml` (frontend) | From `.vercel/project.json` after `vercel link`, or Vercel dashboard |
| `VERCEL_PROJECT_ID` | `ci.yml` (frontend) | Same as above |

> **Netlify note:** the live frontend URL is a Netlify domain. If Netlify is your
> frontend host, you can keep Netlify auto-deploy (no secrets needed) or trigger
> Netlify builds from CI with a *Build hook* URL (`curl -X POST <hook>`), the same
> pattern as the Render step. The Vercel step in `ci.yml` is for Vercel-hosted
> frontends; leave its secrets unset if you don't use Vercel.

### Variables (optional — have production defaults)

| Variable | Used by | Default if unset |
|---|---|---|
| `FRONTEND_URL` | `uptime.yml` | `https://weddingbingoun.netlify.app` |
| `BACKEND_URL` | `uptime.yml` | `https://weddingbingo-api.onrender.com` |

Set these if your domains differ from the defaults. URLs are not sensitive, so
they belong in *Variables*, not *Secrets*.

### Frontend build environment (Netlify / Vercel dashboard)

These are read at **build time** by Vite (and by `scripts/prerender.mjs`), so set
them in the static-host dashboard (or in `netlify.toml` → `[build.environment]`),
not only in this repo. All are optional — the app has working defaults — but
each one fixes a specific production-only symptom.

| Variable | What breaks without it | Default |
|---|---|---|
| `VITE_API_BASE_URL` | Every gallery/contact/admin request 404s, because the static host has no `/api`. Only matters when the API is on a different origin (Render). | `https://weddingbingo-api.onrender.com` (baked in by `vite.config.js`) |
| `SEO_API_BASE` | `sitemap.xml` lists static routes only; published `/gallery/story/<slug>` pages are left to crawler discovery. | unset (static routes only) |
| `VITE_SITE_URL` | Canonical URLs, Open Graph tags, `sitemap.xml` and `robots.txt` point at the placeholder host instead of your domain. | `https://weddingbingoun.netlify.app` |

---

## 2. Setup (step by step)

### A. Database backup (`backup.yml`)

1. **Atlas → Network Access:** GitHub-hosted runners use dynamic IPs. Either
   allow `0.0.0.0/0` (rely on strong auth) or add the runner IP ranges. A
   restrictive allowlist is the #1 cause of `mongodump` connection failures.
2. **Atlas → Database Access:** create a dedicated backup user with the
   `backup` role (or `readWrite` on `weddingbingo`) and use its URI.
3. **GitHub → Settings → Secrets and variables → Actions → Secrets:** add
   `MONGODB_URI` with that URI.
4. Done. Backups run daily at 02:00 UTC and are stored as artifacts
   (`mongodb-backup-<timestamp>`, 30-day retention). Download them from the
   Actions run page → *Artifacts*.

### B. CI (`ci.yml`)

1. No secrets needed for validation-only CI.
2. (Recommended) **Settings → Branches → Add rule** for `main`: require the
   `Frontend (…)` and `Backend (…)` status checks to pass before merging, and
   block force pushes. This is what guarantees "deploy only after green checks"
   when using platform auto-deploy.
3. (Optional) For GitHub-Actions-driven deploys: add the Render/Vercel secrets
   above and turn off auto-deploy in those dashboards.

### C. Uptime monitoring (`uptime.yml`)

1. No configuration needed (defaults point at production).
2. (Optional) Add `FRONTEND_URL` / `BACKEND_URL` variables if your domains change.
3. Runs every 15 minutes. Results appear in the Actions run + job summary.

---

## 3. How to test each workflow manually

All three support **Actions → <workflow> → Run workflow** (`workflow_dispatch`).

### Backup

1. Actions → *Database Backup* → *Run workflow* (optionally set retention days).
2. Watch the steps: *Dump MongoDB* → *Verify backup* (size, `gzip -t`,
   `mongorestore --dryRun`) → *Upload backup artifact*.
3. Confirm the artifact `mongodb-backup-<timestamp>` appears at the bottom of
   the run page. Download it and verify locally:
   `gzip -t weddingbingo-backup-*.archive.gz` and
   `mongorestore --archive --gzip --dryRun --uri="mongodb://localhost:27017/test"`.

### CI

1. Actions → *CI* → *Run workflow* (validates without deploying), or open a PR
   to `main` and watch the checks run.
2. Frontend job: lint (non-blocking, see §5), build, SEO + routing checks.
3. Backend job: `npm ci`, `node --check` on all files, app import smoke test.
4. Deploy job runs **only** on push to `main` (never on PRs/forks).

### Uptime

1. Actions → *Uptime Monitoring* → *Run workflow*.
2. Each check retries up to 3 times with backoff (10s → 20s). The final
   *Summarize and gate* step fails the run if any service is still down.
3. To test the failure path, temporarily set `BACKEND_URL` to a bogus URL
   (e.g. `https://invalid.example.com`) and re-run — the run should fail.

---

## 4. Troubleshooting

### Backup

| Symptom | Likely cause & fix |
|---|---|
| `No MongoDB connection string configured` | `MONGODB_URI` secret missing. Add it (Settings → Secrets). |
| `mongodump` connection timeout / auth error | Atlas Network Access blocks runner IPs, or wrong credentials. Allow runner IPs / `0.0.0.0/0`; verify the backup user's URI. |
| `Archive is suspiciously small` | Dump produced almost nothing — check the URI points at the right cluster/DB and the user has read access. |
| `gzip integrity check failed` / dry-run fails | Archive corrupt or truncated. Re-run; check runner disk/network. |
| Artifact missing | `if-no-files-found: error` tripped — the dump step failed earlier. Check its logs. |

### CI

| Symptom | Likely cause & fix |
|---|---|
| `npm ci` fails (`lock file out of sync`) | Run `npm install` in the affected folder, commit the updated `package-lock.json`. |
| Frontend build fails | Run `npm run build` locally in `frontend/` to reproduce; check for TS/JS errors. |
| SEO/routing check fails | Run `npm run check:seo` / `check:routing` locally after a build; fix the reported page/route. |
| Backend smoke test fails | Run the import command locally in `backend/`; check for bad imports or syntax errors. |
| Deploy step "skipped" notice | Deploy secrets unset — expected when using platform auto-deploy. |

### Uptime

| Symptom | Likely cause & fix |
|---|---|
| Backend `/health` fails intermittently | Render free-tier cold start (sleep). The 60s timeout + retries usually absorb it; consider a paid instance for faster checks. |
| `/api/images` fails but `/health` passes | Database/Atlas issue (the API needs MongoDB; `/health` does not). Check Atlas status and `MONGODB_URI` on Render. |
| Frontend fails | Check the frontend host (Netlify/Vercel) deploy status and DNS. |
| `HTTP 000` | Connection refused/timeout/DNS — service down or URL wrong. Verify the `*_URL` variables. |

---

## 5. Known pre-existing issue: frontend lint

`npm run lint` currently reports **22 errors / 5 warnings** on `main`
(unused `motion` imports, unused vars, empty `catch` blocks, and
`react-hooks/set-state-in-effect` in admin pages). These pre-date the workflows.

- The CI lint step is therefore `continue-on-error: true` (non-blocking) so CI
  stays green while the debt is visible in the logs.
- **To enforce lint:** fix the errors (`cd frontend && npm run lint`), then
  remove `continue-on-error: true` from the lint step in `ci.yml`.
- Build, SEO, routing, and backend checks are blocking (they pass on `main`).

## 6. Security notes

- Secrets are never echoed; GitHub masks them in logs. The backup URI is passed
  via Docker `--env-file` from a `0600` temp file that is deleted after the run.
- Backup files live only in GitHub Artifacts (never in git; `/backup/` is
  gitignored). Artifacts are private to the repo and encrypted at rest.
- All workflows run with `permissions: contents: read` and pinned action versions.
- Deploys never run on pull requests, so fork PRs cannot trigger deployments
  (and forks have no access to secrets anyway).
