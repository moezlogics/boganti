# Deploying Boganti

This guide covers the Boganti website (Next.js 16) and its admin panel at `/admin`. The server runs Ubuntu with CloudPanel, PM2 and Cloudflare.

| Part | Where it lives |
| --- | --- |
| App | A CloudPanel **Node.js site** for `boganti.com`, run by PM2 as the site user `boganti`, on port `3142` |
| Code folder | `/home/boganti/htdocs/boganti.com` |
| Database | PostgreSQL on the same server, database `boganti`. It is the database the demo (`boganti.adca.pk`) was set up with, so content, admins and bookings carry over |
| Admin uploads | `UPLOAD_DIR` = `/home/boganti/uploads`, **outside** the code folder. Back it up |
| Original site photos and videos | `public/media`, `public/videos`, shipped with the code |
| CDN / SSL | Cloudflare, in front of CloudPanel |

**Requirements:** Node.js 20.9 or newer (Node 22 LTS recommended), and about 2 GB of free RAM while `next build` runs.

> CloudPanel's **Databases** tab only makes MySQL/MariaDB databases. Boganti uses PostgreSQL, which is installed on the server separately. It already exists from the demo.

---

## The rules that prevent most problems

1. **Updates and PM2 run as root, through the update script.** Since 19 Dec 2026 the site runs under root's PM2 (service `pm2-root`), and every update is `bash /root/update-boganti.sh` as root (see [section 2](#2-updating-the-site)). The script takes ownership of the folder while it installs and builds, then gives it back to `boganti` so CloudPanel's file manager keeps working. Do not start the site from the `boganti` user's PM2 as well: two PM2s fight over port 3142. Sections 1.4–1.5 below describe the first setup, which used the site user.
2. **Migrate before you build.** Run `npx prisma migrate deploy` first, then `npm run build`. The build reads the database, so it fails or bakes in stale pages if a new column is missing.
3. **Migrations are code.** `prisma/migrations/**/migration.sql` ships with the code. Never delete or edit a migration that has already run in production.
4. **Install with dev packages.** The build needs them: `npm ci --include=dev`. If `npm ci` fails because the server's npm is older than the one that wrote `package-lock.json`, use `npm install --include=dev`.
5. **Never share or commit `.env`.** It holds the database password and the session key.

---

## 1. Going live on boganti.com

### 1.1 CloudPanel

**Sites → Add Site → Create a Node.js Site.** Domain `boganti.com`, Node.js 22, app port **3142**. CloudPanel creates the site user `boganti` and the folder `/home/boganti/htdocs/boganti.com`. Under the site's **SSL/TLS** tab, issue a Let's Encrypt certificate, or install a Cloudflare Origin certificate.

### 1.2 Code and `.env`

1. Upload `boganti-code.zip` into `/home/boganti/htdocs/boganti.com` and extract it there (CloudPanel File Manager, or `unzip boganti-code.zip`). Then delete the zip.
2. Upload the prepared `.env` into the same folder.
3. Open `.env` and replace the `DATABASE_URL` line with the **same line from the demo's `.env`** (`/home/adca-boganti/htdocs/boganti.adca.pk/.env`). That points the live site at the demo's database.

| Variable | Live value |
| --- | --- |
| `DATABASE_URL` | Same as the demo |
| `NEXT_PUBLIC_SITE_URL` | `https://boganti.com`, no trailing slash. Read at **build** time |
| `PORT` | `3142`, the app port in CloudPanel |
| `NOINDEX` | Empty, so search engines may index the site. Read at build time |
| `JWT_SECRET`, `IP_HASH_SALT` | Long random strings (already generated). Changing `JWT_SECRET` signs every admin out |
| `UPLOAD_DIR` | `/home/boganti/uploads` |
| `ADMIN_1_...` | Optional. Only used by `npm run admins:sync` (see section 4) |

### 1.3 Copy the demo's uploads (as root)

Photos uploaded in the demo's admin are stored in the demo's folder. The database points to them, so copy them over:

```bash
mkdir -p /home/boganti/uploads
cp -a /home/adca-boganti/uploads/. /home/boganti/uploads/
chown -R boganti:boganti /home/boganti/uploads /home/boganti/htdocs/boganti.com
```

### 1.4 Install, migrate, build (as `boganti`)

```bash
su - boganti                      # from root; or SSH in as boganti
cd ~/htdocs/boganti.com
chmod 600 .env
mkdir -p logs
npm ci --include=dev || npm install --include=dev
npx prisma migrate deploy         # "No pending migrations" is expected
npm run build
```

There is no seed step: the database already holds all the content.

### 1.5 Start with PM2, and after every reboot

> This was the first setup (PM2 as `boganti`). The update script in section 2 now moves the site to root's PM2 and removes the crontab line below.

```bash
command -v pm2 || npm install -g pm2
pm2 start ecosystem.config.js
pm2 save
(crontab -l 2>/dev/null; echo "PATH=$PATH"; echo "@reboot pm2 resurrect > /dev/null 2>&1") | crontab -
```

The last line is CloudPanel's way to start PM2 after a reboot: it saves the current `PATH` (with this user's Node.js) in the site user's crontab. Run it once.

Check it:

```bash
curl -s http://127.0.0.1:3142/api/health   # {"status":"healthy",...}
pm2 logs boganti --lines 50
```

CloudPanel's nginx proxies `boganti.com` to port 3142.

### 1.6 Switch off the demo

The demo and the live site share the database. Each app keeps its own page cache, so an edit made in one admin shows on the other only after up to an hour. Once boganti.com works, stop the demo, and make admin edits on boganti.com only:

```bash
su - adca-boganti
pm2 delete boganti && pm2 save
crontab -e                        # delete the PATH= and "@reboot pm2 resurrect" lines
```

In CloudPanel you can then delete the `boganti.adca.pk` site. **Do not delete the database.**

Check that no demo address is saved in the content (for example a link typed in the admin). As `boganti`, in the code folder:

```bash
pg_dump --data-only "$(grep -o 'postgresql://[^?"]*' .env)" | grep -o 'https\?://[a-z0-9.-]*adca\.pk[^" <]*' | sort | uniq -c
```

No output means nothing to fix. Otherwise change those links in the admin. Also delete any test bookings made on the demo under **Admin → Booking requests**.

### 1.7 Cloudflare

- **DNS:** an `A` record for `boganti.com`, plus `www`, pointing to the server, with the proxy (orange cloud) turned on.
- **SSL/TLS mode: Full (strict).**
- **Redirect `www` to the apex domain.** Use a Redirect Rule: `www.boganti.com/*` goes to `https://boganti.com/${1}` with status 301. Or make CloudPanel's vhost redirect. Each page must have one address.
- **Caching:** keep the defaults. **Do not** add a "Cache Everything" rule for pages. One URL serves English or Arabic depending on the visitor's language cookie. Pages already send `CDN-Cache-Control: no-store`, but a forced cache rule overrides that and shows Arabic visitors English pages, or the other way round. Photos (`/media`, `/videos`, `/uploads`, `/_next/static`) are sent with long cache headers and are cached safely.
- **Never** cache or apply WAF challenges to `/admin` or `/api`. A "Bot Fight" challenge on `/api/leads` blocks real bookings.
- The real visitor IP comes from `CF-Connecting-IP`. The app reads it for rate limiting.

### 1.8 Google

1. Add `https://boganti.com` to Google Search Console and submit `https://boganti.com/sitemap.xml`.
2. In **Admin → Redirects**, add a 301 for any old address the Lovable site used that this site does not have. The main pages keep the same paths: `/car-rental`, `/luxury-cars`, `/supercars`, `/family-cars`, `/large-vehicles`, `/travel-packages`, `/airport-transfers`, `/off-road`, `/desert-safari`, `/booking`, `/blog`.

---

## 2. Updating the site

Push the changes to GitHub (`main`), then on the server, **as root**:

```bash
bash /root/update-boganti.sh
```

`/root/update-boganti.sh` is a copy of [`scripts/update-live.sh`](../scripts/update-live.sh). It lives outside the site folder, because the script replaces the files in that folder. To put it on the server the first time (and after the script itself changes), as root:

```bash
curl -fsSL https://raw.githubusercontent.com/moezlogics/boganti/main/scripts/update-live.sh -o /root/update-boganti.sh
```

The script:

1. checks that root has Node.js 20.9 or newer (root's own, or the one `boganti` installed with nvm);
2. makes the site folder an exact copy of GitHub `main`. It also works when the folder came from a zip and has no git yet, and when a plain `git pull` is blocked by files that were changed on the server. `.env`, `node_modules`, `.next` and the uploads folder are not in git, so they stay;
3. runs `npm ci`, only when `package-lock.json` or Node.js changed (it first deletes `node_modules`, which the running site uses);
4. checks the server and the database: starts PostgreSQL if it is down, and (once) makes systemd restart it by itself after a crash (`/etc/systemd/system/postgresql@.service.d/restart.conf`). It prints disk use, memory, out-of-memory kills and PostgreSQL errors of the last 7 days, runs `npx prisma migrate deploy`, and checks that the site can read the database: vehicles, packages, connections in use, and each car category as SHOWN or HIDDEN;
5. builds the new version into `.next-new` while the live site keeps running from `.next`. A failed build changes nothing;
6. stops the old `boganti`-user PM2 (and its `@reboot` crontab line) if it still runs, swaps `.next-new` in, and reloads or starts the site in root's PM2, also after a reboot (`pm2-root` service);
7. checks `/api/health`. If the new version does not answer, it puts the previous build back (the failed one stays in `.next-failed`) and stops. Finally it checks that `/car-rental` shows the car list, and gives the folder back to `boganti`.

It stops with a red **STOP** message saying what to fix when something is wrong: not run as root, `.env` missing, Node.js too old, GitHub not reachable, PostgreSQL not starting, the database not readable, the build failing, or the new version not answering.

If the car list, `/car-rental` or the Car Rental menu shows no cars, read the category lines the script prints: only categories that are **Published** and **Show as a category card** (Admin → Car categories) appear there.

### When the database has a problem

The site is built to ride it out:

- Every database read is retried for a few seconds (restart, crash recovery, too many connections), see `lib/prisma.ts`.
- A read that still fails is never saved as "empty". Pages keep showing their last good copy, and they refresh once the database answers again. A page that has no copy yet (for example `/booking` right after a restart) shows a short "We'll be right back" page in English and Arabic (`app/global-error.tsx`).
- Each process opens at most 5 connections (2 per build worker), and the build uses at most 4 workers (`next.config.js`). Before this, the build opened enough connections on a many-core server to exceed PostgreSQL's limit of 100. Some reads failed, and the pages were built without car categories.

Useful commands, as root: `pm2 status`, `pm2 logs boganti --lines 50`, `pm2 restart boganti`.

Do not edit code on the server: the next update replaces it. Change it locally, push, run the script.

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
- **Admin accounts:** managed under **Admin → Users**. From the server, `npm run admins:sync` makes the `ADMIN_1_...`, `ADMIN_2_...` accounts in `.env` the only active ones (creates or updates them and switches the rest off). Use it to reset a forgotten password, then remove the passwords from `.env` again if you like.

---

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| `EACCES: permission denied` from Prisma, or `npm install` fails on `node_modules` | Something ran as root. As root, run `chown -R boganti:boganti /home/boganti/htdocs/boganti.com /home/boganti/uploads`, then repeat the step as the site user |
| Build fails with `The column ... does not exist` | You built before migrating. Run `npx prisma migrate deploy`, then build again |
| `npm ci` complains that the lock file is out of sync | The server's npm is too old for the lock file. `npm install` works (see rule 4) |
| Build is killed or says `JavaScript heap out of memory` | Run `NODE_OPTIONS=--max-old-space-size=2048 npm run build`, or add swap |
| 502 Bad Gateway | Run `pm2 status` and `pm2 logs boganti`. Check that the app port in CloudPanel is 3142 and `PORT` in `.env` is the same |
| Uploaded photos disappear after a deploy | `UPLOAD_DIR` is unset or points inside the app folder. Set it to a folder outside, then move the files there |
| Admin keeps signing out | `JWT_SECRET` changed, or the site is served on two hosts (`www` and the apex). Redirect one to the other |
| Arabic visitors see English pages (or the other way round) | A Cloudflare "Cache Everything" rule is caching pages. Remove it and purge the cache |
| Change in admin not visible | Hard-refresh the page. If it still shows the old content, run `pm2 restart boganti` to clear the in-memory cache, and report it as a bug |

## Local development

```bash
cp .env.example .env              # point DATABASE_URL at a local PostgreSQL
npm install
npx prisma migrate dev
npm run db:seed                   # all site content; first admin from SEED_ADMIN_*
npm run dev                       # http://localhost:3200
```
