# Deploying Boganti

This guide covers the Boganti website (Next.js 16) and its admin panel at `/admin`. The server runs Ubuntu with CloudPanel, PM2 and Cloudflare.

| Part | Where it lives |
| --- | --- |
| App | A CloudPanel **Node.js site**, run by PM2 as the site user, on port `3140` |
| Database | PostgreSQL 14 or newer, one database `boganti` |
| Admin uploads | `UPLOAD_DIR`, a folder **outside** the app folder. Back it up |
| Original site photos and videos | `public/media`, `public/videos`. These are in git |
| CDN / SSL | Cloudflare, in front of CloudPanel |

**Requirements:** Node.js 20.9 or newer (Node 22 LTS recommended), and about 2 GB of free RAM while `next build` runs.

---

## The rules that prevent most problems

1. **Do everything as the site user, never as root.** Run `git`, `npm`, `npx prisma` and `pm2` as that user. If a command runs as root, root owns the files it creates. Later the site user cannot overwrite them, and Prisma fails with `EACCES: permission denied` (most often on `node_modules/.prisma`). To fix it, see the [troubleshooting](#troubleshooting) section.
2. **Migrate before you build.** Run `npx prisma migrate deploy` first, then `npm run build`. The build reads the database, so it fails or bakes in stale pages if a new column is missing.
3. **Migrations are code.** `prisma/migrations/**/migration.sql` is committed on purpose. The `.gitignore` ignores other `*.sql` files but explicitly keeps these. Never ignore them, and never edit a migration that has already run in production.
4. **`npm ci` can fail on the server.** The server's npm is older than npm 11, which wrote `package-lock.json`, and that can make `npm ci` fail. When it does, use `npm install`, but don't commit the lock file the server rewrites. The deploy commands below fall back automatically.
5. **Never commit secrets.** `.env`, `.admin-credentials.local`, `storage/` and service-account files are all git-ignored. Keep them that way.

---

## 1. First deploy

### 1.1 CloudPanel

1. **Sites → Add Site → Create a Node.js Site.** Domain `boganti.com`, Node.js version 22, app port **3140**. CloudPanel creates a site user, for example `boganti`, and its home folder `/home/boganti/htdocs/boganti.com`.
2. **Databases → Add Database.** Name `boganti`. Create a user with a strong password, and keep the connection details for `.env`.
3. Under the site's **SSL/TLS** tab, issue a Let's Encrypt certificate, or install a Cloudflare Origin certificate.

### 1.2 Code and settings

SSH in **as the site user** (or `su - boganti` from root), then:

```bash
cd ~/htdocs/boganti.com
git clone <your-repo-url> .
cp .env.example .env
nano .env
```

Fill in `.env`:

| Variable | Value |
| --- | --- |
| `DATABASE_URL` | `postgresql://USER:PASSWORD@127.0.0.1:5432/boganti?schema=public`. URL-encode special characters in the password |
| `JWT_SECRET` | Output of `openssl rand -hex 48`. If it changes, every admin is signed out |
| `NEXT_PUBLIC_SITE_URL` | `https://boganti.com`, with no trailing slash. Canonical URLs, the sitemap and JSON-LD use it. It is read at **build** time, so rebuild after changing it |
| `IP_HASH_SALT` | Output of `openssl rand -hex 24` |
| `SEED_ADMIN_EMAIL` | The first admin's email |
| `SEED_ADMIN_PASSWORD` | A strong password, at least 10 characters. Leave it empty and the seed writes a random one to `.admin-credentials.local` |
| `UPLOAD_DIR` | `/home/boganti/uploads`. This must be **outside** the app folder, so a fresh clone or `git clean` cannot delete it |
| `NOINDEX` | Leave empty in production. Set it to `1` on a staging copy, so `robots.txt` blocks crawlers. Read at build time |

```bash
mkdir -p /home/boganti/uploads logs
chmod 600 .env
```

### 1.3 Install, migrate, seed, build

```bash
npm ci || npm install
npx prisma migrate deploy
npm run db:seed          # first time only: vehicles, tours, pages, texts, first admin
npm run build
```

The seed only fills empty tables, so running it again does no harm. If you left `SEED_ADMIN_PASSWORD` empty, read the password with `cat .admin-credentials.local`, sign in, change it under **Admin → Change password**, then delete the file.

### 1.4 Start with PM2

```bash
pm2 start ecosystem.config.js
pm2 save
pm2 startup             # prints one command: run THAT command as root, once
```

Check it:

```bash
curl -s http://127.0.0.1:3140/api/health   # {"status":"healthy",...}
pm2 logs boganti --lines 50
```

CloudPanel's nginx already proxies the domain to port 3140.

### 1.5 Cloudflare

- **DNS:** an `A` record for `boganti.com`, plus `www`, pointing to the server, with the proxy (orange cloud) turned on.
- **SSL/TLS mode: Full (strict).**
- **Redirect `www` to the apex domain.** Use a Redirect Rule: `www.boganti.com/*` goes to `https://boganti.com/${1}` with status 301. Or make CloudPanel's vhost redirect. Each page must have one address.
- **Caching:** keep the defaults. **Do not** add a "Cache Everything" rule for pages. One URL serves English or Arabic depending on the visitor's language cookie. Pages already send `CDN-Cache-Control: no-store`, but a forced cache rule overrides that and shows Arabic visitors English pages, or the other way round. Photos (`/media`, `/videos`, `/uploads`, `/_next/static`) are sent with long cache headers and are cached safely.
- **Never** cache or apply WAF challenges to `/admin` or `/api`. A "Bot Fight" challenge on `/api/leads` blocks real bookings.
- The real visitor IP comes from `CF-Connecting-IP`. The app reads it for rate limiting.

### 1.6 Google

1. Add `https://boganti.com` to Google Search Console and submit `https://boganti.com/sitemap.xml`.
2. In **Admin → Redirects**, add a 301 for any old address the Lovable site used that this site does not have. The main pages keep the same paths: `/car-rental`, `/luxury-cars`, `/supercars`, `/family-cars`, `/large-vehicles`, `/travel-packages`, `/airport-transfers`, `/off-road`, `/desert-safari`, `/booking`, `/blog`.

---

## 2. Updating the site

As the site user:

```bash
cd ~/htdocs/boganti.com
git pull
npm ci || npm install
npx prisma migrate deploy
npm run build
pm2 reload boganti
```

`git status` should be clean before you pull. If `package-lock.json` shows as changed because `npm install` rewrote it, run `git checkout package-lock.json`.

Content that admins edit (texts, vehicles, prices, photos) lives in the database and `UPLOAD_DIR`. A deploy never touches it.

---

## 3. Backups

Back up two things: the database and the uploads folder. The repo has everything else.

```bash
# as the site user, e.g. daily from cron
pg_dump "$DATABASE_URL" -Fc -f ~/backups/boganti-$(date +%F).dump
tar -czf ~/backups/uploads-$(date +%F).tar.gz -C /home/boganti uploads
find ~/backups -mtime +14 -delete
```

CloudPanel can also back up databases on a schedule (**Admin Area → Backups**), and so can its remote storage options. Copy the backups off the server.

To restore:

```bash
pg_restore --clean --no-owner -d "$DATABASE_URL" boganti-YYYY-MM-DD.dump
tar -xzf uploads-YYYY-MM-DD.tar.gz -C /home/boganti
pm2 restart boganti
```

Restart after a restore, so the page cache rebuilds from the restored data.

---

## 4. How the site is put together

- **Languages:** English and Arabic share the same URLs. The language is stored in the `NEXT_LOCALE` cookie, set by the switcher or by `?lang=ar`, which redirects to the clean URL. Search engines see English. Old `/en/...` addresses get a 301 to the plain path.
- **Content:** every page text, photo, price, vehicle, tour, review, FAQ and blog article is edited in `/admin`. An admin save updates the live site straight away. There is no rebuild.
- **Uploads:** photos uploaded in the admin are resized to at most 2400 px and saved as WebP in `UPLOAD_DIR`. The app serves them at `/uploads/...`. Videos (MP4 or WebM, up to 80 MB) are stored as they are.
- **Bookings:** every booking form is saved under **Admin → Booking requests**, so nothing gets lost. The customer is then offered a WhatsApp message with their booking summary. No email is sent, because no mail server is configured.
- **SEO:** each page has its own title, description and canonical URL, editable under **Admin → Page titles**. The site also serves `/sitemap.xml` (refreshed every hour), `/robots.txt`, and JSON-LD for the business, vehicles, tours, transfers, articles and breadcrumbs.
- **Health check:** `GET /api/health` returns 200 when the database answers, so it can be used for uptime monitoring.

---

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| `EACCES: permission denied` from Prisma, or `npm install` fails on `node_modules` | Something ran as root. As root, run `chown -R boganti:boganti /home/boganti/htdocs/boganti.com /home/boganti/uploads`, then repeat the step as the site user |
| Build fails with `The column ... does not exist` | You built before migrating. Run `npx prisma migrate deploy`, then build again |
| `npm ci` complains that the lock file is out of sync | The server's npm is too old for the lock file. `npm install` works (see rule 4) |
| Build is killed or says `JavaScript heap out of memory` | Run `NODE_OPTIONS=--max-old-space-size=2048 npm run build`, or add swap |
| 502 Bad Gateway | Run `pm2 status` and `pm2 logs boganti`. Check that the app port in CloudPanel is 3140 |
| Uploaded photos disappear after a deploy | `UPLOAD_DIR` is unset or points inside the app folder. Set it to a folder outside, then move the files there |
| Admin keeps signing out | `JWT_SECRET` changed, or the site is served on two hosts (`www` and the apex). Redirect one to the other |
| Arabic visitors see English pages (or the other way round) | A Cloudflare "Cache Everything" rule is caching pages. Remove it and purge the cache |
| Change in admin not visible | Hard-refresh the page. If it still shows the old content, run `pm2 restart boganti` to clear the in-memory cache, and report it as a bug |

## Local development

```bash
cp .env.example .env              # point DATABASE_URL at a local PostgreSQL
npm install
npx prisma migrate dev
npm run db:seed
npm run dev                       # http://localhost:3200
```
