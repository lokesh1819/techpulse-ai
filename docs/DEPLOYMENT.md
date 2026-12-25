# Beginner-Friendly Deployment Guide (₹0/month)

## 1. Prerequisites

1. **Node.js 22 LTS** — on Windows install with:
   ```powershell
   winget install OpenJS.NodeJS.LTS
   ```
   Restart your terminal and confirm:
   ```powershell
   node -v
   npm -v
   ```
2. **Git** (already installed on this machine).
3. A free **Cloudflare account** (no credit card required for Workers Free + D1 Free).
4. Optional: a free **GitHub account** for CI/CD.

## 2. Install Project Dependencies

```powershell
npm install
```

## 3. Authenticate with Cloudflare & Create D1 Database

```powershell
npx wrangler login
npx wrangler d1 create techpulse-db
```

Copy the printed `database_id` into `wrangler.jsonc`:
```jsonc
"database_id": "YOUR-REAL-UUID-HERE"
```

## 4. Apply Database Schema & Seed 30 Verified Sources

```powershell
# Local D1 (for dev testing)
npm run db:migrate:local

# Remote production D1
npm run db:migrate:remote
```

## 5. Configure Admin Secrets (Never Hardcode!)

Generate a PBKDF2-SHA256 password hash and a random session secret:

```powershell
npm run admin:hash -- "YourStrongUniquePassword123!"
node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
```

For **local development**, create `.dev.vars` (git-ignored):
```ini
ADMIN_USERNAME=admin
ADMIN_PASSWORD_HASH=pbkdf2:100000:...
SESSION_SECRET=...
```

For **production**, upload secrets securely to Cloudflare:
```powershell
npx wrangler secret put ADMIN_USERNAME
npx wrangler secret put ADMIN_PASSWORD_HASH
npx wrangler secret put SESSION_SECRET
```

## 6. Verify Live RSS Feeds

```powershell
npm run feeds:verify
```

Disable any feed that returns errors or blocks automated requests in your region via `/admin`.

## 7. Run Locally & Verify

```powershell
npm run build
npm run dev:worker
```
Open `http://127.0.0.1:8787`, sign in at `/admin`, and click **Run Collection Now** to populate real live articles!

## 8. Deploy 24/7 to Cloudflare Workers

Update `SITE_URL` in `wrangler.jsonc` to your free `*.workers.dev` URL (or custom domain), then deploy:

```powershell
npm run deploy
```

Cloudflare automatically activates the `*/5 * * * *` Cron Trigger. Verify automated runs under **Cloudflare Dashboard → Workers & Pages → techpulse-ai → Logs** or inside `/admin → Collection Logs`.

## 9. Backups & Restoring D1

Export a full backup (with FTS5 support):
```powershell
npm run db:export
```

Restore to a fresh database by running migrations (`0001` & `0002`) first and then importing article rows.

## 10. Troubleshooting

- **`no such table: articles`** → Run `npm run db:migrate:local` (or `--remote`).
- **Admin login returns 503** → Set `SESSION_SECRET` (at least 16 chars) via `wrangler secret put SESSION_SECRET` or `.dev.vars`.
- **Empty homepage right after deploy** → Wait up to 5 minutes for the first Cron Trigger, or sign in to `/admin` and click **Run Collection Now**.
- **Feed fails in Admin** → Some feeds rate-limit or block generic user-agents; check error text in `Collection Logs` or disable the source.
