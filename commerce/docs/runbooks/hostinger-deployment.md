# Deploying on Hostinger (managed Node.js, Business/"Unlimited" plan)

Two Node.js apps built from this Git repository, one MySQL database and one cron entry. No SSH, Docker, Redis or
workers are needed: the API build applies migrations, seeds the base taxonomy and creates the first owner.
Hostinger installs the pnpm workspace (detected from `commerce/pnpm-lock.yaml`), runs the build script, then runs the
entry file. Apps sleep when idle and wake on the next request, so scheduled work runs from cron (step 4).

## 1. Database
hPanel → **Databases → Management**: create a database and user. Note the database name, user, password and the
MySQL host shown on that page.

## 2. API app
hPanel → **Websites → Add website → Node.js app → Import Git repository** → `NumericcVastu`, then **Set up manually**:

| Setting | Value |
|---|---|
| Framework preset | Express |
| Package manager | **pnpm** |
| Branch | `main` |
| Node.js version | 22.x |
| Root directory | `commerce` |
| Build | automatic: `pnpm install` runs the `postinstall` build for `BUILD_TARGET=api` (`scripts/hostinger-build.mjs`) |
| Entry file | `server.js` (the default; it starts the app named by `BUILD_TARGET`) |
| Domain | temporary domain first; later `api.<domain>` |

Environment variables: **Import .env** with the API file (a filled copy of the API section of `.env.example`):
`BUILD_TARGET=api`, `NODE_ENV=production`, `DATABASE_URL`, new random `SESSION_SECRET`, `ENCRYPTION_KEY` (back it up separately),
`CRON_JOB_SECRET`, `WEB_REVALIDATE_SECRET`, `APP_BASE_URL` / `CORS_ORIGINS` (the admin app's address),
`API_BASE_URL` (this app's address), `ALLOW_LIVE_PAYMENTS=false`, `DEV_TOOLS=false`, and for the first deploy
`BOOTSTRAP_OWNER_EMAIL`, `BOOTSTRAP_OWNER_NAME`, `STAFF_PASSWORD` (12+ characters).

The build then runs `prisma generate`, compiles contracts and API, applies any new migrations (`prisma migrate deploy`
runs only when the database is missing one), the idempotent base seed,
and creates the owner if that email has no account. After the first successful deploy, **delete `STAFF_PASSWORD`**
from the app's variables (the owner keeps the password; the owner enrols an authenticator at first sign-in).
Set `SKIP_MIGRATIONS=true` to build without touching the database.

If the build stops at `prisma migrate deploy` with `spawn … schema-engine … EACCES`, Hostinger refused to run Prisma's
migration program. The old version stays live. Ask Hostinger to allow it, or apply the migration from a computer that can
reach the database, then redeploy: with nothing left to apply, the build does not need the program.

Check `https://<api address>/api/v1/health/ready` → `{"status":"ready"}`.

## 3. Admin / web app
A second Node.js app from the same repository:

| Setting | Value |
|---|---|
| Framework preset | Express (server.js serves the built Next app from apps/web) |
| Package manager | **pnpm** |
| Root directory | `commerce` |
| Build | automatic, as for the API, with `BUILD_TARGET=web` |
| Entry file | `server.js` |

Environment variables: `BUILD_TARGET=web`, `API_INTERNAL_URL` (the API address; fixed into the `/api/v1` proxy **at build time**, so
redeploy after changing it), `NEXT_PUBLIC_SITE_URL` (this app's address), `WEB_REVALIDATE_SECRET` (same as the API), and
`STORE_OPEN=true` once the crystal shop may be seen (read at build and at run time; until then visitors get the "opening soon" page).

`WEB_REVALIDATE_SECRET` must be the same in both apps for a second reason: with it the shop tells the API which visitor a
request is from. Without it the API sees one address for everybody, and all shoppers share one request limit. To check,
open `https://<api address>/api/v1/certificates/verify/none` and the same path on the shop from one computer, in turns:
the `ratelimit-remaining` header must keep counting down across both.

When the admin address changes, update the API's `APP_BASE_URL` and `CORS_ORIGINS` and redeploy the API too.
The back office is at `/admin`.

## 4. Cron (every minute)
hPanel → **Advanced → Cron Jobs**, custom command:
`curl -fsS -X POST -H "Authorization: Bearer <CRON_JOB_SECRET>" -H "Content-Type: application/json" -d '{}' https://<api address>/api/v1/internal/jobs/run`
Jobs are finite and leased; overlapping runs are safe. Without cron, unpaid orders and stock holds are not released.

## 5. Media
With `STORAGE_DRIVER=local`, photos are kept in `/home/<account>/numericcvaastu-media`, **outside** the app, because each
redeploy replaces the app's own folder with everything in it. Leave `STORAGE_LOCAL_DIR` unset, or give another full path
outside the app (no name in it may start with a dot). The folder is made with the first upload and holds `journal/` and
`products/`. Back it up like the database; to restore, extract the copy there in hPanel → File Manager.

The main website's videos can live here too, so that a deployment does not download them every time: upload the `.mp4`
files of `public/videos` to `numericcvaastu-media/website/videos` (and those of `public/videos/bg` to `website/videos/bg`).
Open `https://<api address>/api/v1/media/website/videos/student-feedback-01.mp4`; when every video plays there, delete it
from `public/videos`. Its address on the website stays the same. Keep the posters in the repository.

For many product photos use S3-compatible storage (Cloudflare R2 / Backblaze B2) with a CDN domain instead:
`STORAGE_DRIVER=s3`, the `OBJECT_STORAGE_*` variables and `PUBLIC_MEDIA_BASE_URL`, and allow `PUT` from the web origin
in the bucket's CORS.

## 6. Email
Staff sign-in uses password + authenticator, so the back office works without email. Customer sign-in codes and order
emails need SMTP: create `orders@<domain>` in Hostinger Email and set `MAIL_DRIVER=smtp`,
`SMTP_URL=smtps://orders%40domain:PASSWORD@smtp.hostinger.com:465`. Set `TEAM_EMAIL` to the address the team reads: new
bookings, new shop orders, and orders that need a person (cancel requests, failed refunds, double payments) are sent there.

## 7. After deploy
Back office → set up MFA → Settings (delivery, tax after review, returns, invoice) → Payments setup in **test** mode →
place a test order end to end → follow `go-live.md`.

## Updating
Push to `main`; both apps rebuild. Migrations are additive, but take a database backup (hPanel → Databases →
phpMyAdmin → Export, or the daily backups) before deploying a change that adds one.

## 8. Process limit ("Max processes")
The plan allows 120 processes for **all** its websites together, and Hostinger counts every thread: one Next.js app uses
about 11. `www` and the bare domain each run their own copy. At the limit, sites answer slowly or with 503.

In **every** Node.js app (website, API, admin, crystal shop) set these two variables, then restart the app:
```
UV_THREADPOOL_SIZE=2
NODE_OPTIONS=--v8-pool-size=2
```
`server.js` already sets the first one for the API, admin and shop; the second only works as a variable.

Keep every Next.js settings file as `next.config.mjs`. With a `next.config.ts` one copy used 73 processes instead of 9.

If the limit is reached: hPanel → the plan's **Resource Usage** → **Stop running processes**, then open each site once.
Copies left by older deployments keep running until this is done or the app is restarted. See Hostinger's
[503 and too many processes](https://www.hostinger.com/support/how-to-fix-503-and-too-many-processes-errors-on-node-js-websites-at-hostinger/) guide.
