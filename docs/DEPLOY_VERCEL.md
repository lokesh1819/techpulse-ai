# Vercel + GitHub + Neon Postgres Deployment Guide (₹0/month)

Your Vercel project **`techpulse-ai`** (`prj_taBM2vvUFmmZW8Npxm8fsLIQVah1`, team `ascenders2`) is already created and ready for:
- **Frontend:** React 19 + Vite + Tailwind CSS v4 (`dist/`)
- **API & SEO Catch-All:** `api/index.ts` (reuses `worker/router.ts` & `worker/seo.ts`)
- **Automated 24/7 Collection:** `api/collect.ts` via **Vercel Schedules** (`*/15 * * * *`, private `schedule/v1beta` trigger — fastest Hobby free-tier cadence, no `CRON_SECRET` needed)
- **Database:** **Neon Serverless Postgres** via `api/_lib/neonAdapter.ts` with native **weighted `tsvector` + GIN full-text search**

## Step 1: Add Free Neon Postgres in Vercel

1. Open your Vercel project **`techpulse-ai`** → **Storage** → **Create Database** → select **Neon Postgres** (Free plan, no credit card).
2. Connect it to **`techpulse-ai`** — Vercel automatically injects `DATABASE_URL` / `POSTGRES_URL` / `DATABASE_URL_POOLED`.
3. Copy `DATABASE_URL` from Vercel → **Settings → Environment Variables**, then initialize the schema and seed all **65 categories + 30 verified RSS/Atom sources**:
   ```powershell
   $env:DATABASE_URL = "postgresql://USER:PASS@ep-xxx.aws.neon.tech/neondb?sslmode=require"
   npm.cmd run db:init:neon
   ```

## Step 2: Set Admin Secrets in Vercel Environment Variables

Generate your PBKDF2-SHA256 password hash and session secret:
```powershell
npm.cmd run admin:hash -- "YourStrongUniquePassword123!"
node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
```
Add these 3 variables under **Vercel Project → Settings → Environment Variables** (Production & Preview):
- `ADMIN_USERNAME` = `admin` (or your chosen username)
- `ADMIN_PASSWORD_HASH` = `pbkdf2:100000:...`
- `SESSION_SECRET` = `<random 32+ byte base64url string>`

## Step 3: Push to GitHub & Connect to Vercel

Create a new GitHub repo under **`lokesh1819`** (e.g. `techpulse-ai`), then inside `c:\Users\Lokesh\Downloads\Tech news portal`:
```powershell
git init
git add .
git commit -m "TechPulse AI: Vercel + Neon Postgres + Vercel Schedules"
git branch -M main
git remote add origin https://github.com/lokesh1819/techpulse-ai.git
git push -u origin main
```
*(Important: run `git init` inside the `Tech news portal` folder itself — there is a separate empty `.git` folder in `Downloads/`.)*

Connect **`lokesh1819/techpulse-ai`** in **Vercel → Project Settings → Git**. Every push to `main` automatically deploys to production, and GitHub Actions (`.github/workflows/ci-deploy.yml`) runs type-check, tests, and build on every push/PR.

## Step 4: Populate Initial News

Once deployed:
1. Open `https://<your-vercel-domain>/admin` and sign in.
2. Click **Run Collection Now** to pull live news immediately.
3. From then on, **Vercel Schedules** (`collect-news`) automatically runs `api/collect.ts` every 15 minutes 24/7!
