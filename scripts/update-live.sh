#!/usr/bin/env bash
# Update boganti.com to the latest code on GitHub (main). Run it as ROOT:
#
#   bash /root/update-boganti.sh
#
# What it does: makes the site folder an exact copy of GitHub main (works even
# when the folder came from a zip and has no git yet), installs packages,
# checks the server and PostgreSQL (starts it if it is down, and makes it
# restart by itself after a crash), applies database migrations, builds the
# new version NEXT TO the live one (the site stays up; a failed build changes
# nothing), swaps it in, runs it with root's PM2 (also after a reboot), and
# goes back to the previous version if the new one does not answer.
# Kept as they are: .env, the uploads folder and the database content.
#
# The first run also moves the site from the site user's PM2 (the old setup)
# to root's PM2: it stops the old process and removes its @reboot entry.
set -eo pipefail

APP="${APP:-/home/boganti/htdocs/boganti.com}"
SITE_USER="${SITE_USER:-boganti}"   # CloudPanel owner of the folder
REPO="https://github.com/moezlogics/boganti.git"
NAME="boganti"

say() { printf '\n\033[1;33m==> %s\033[0m\n' "$*"; }
ok() { printf '\033[1;32m%s\033[0m\n' "$*"; }
warn() { printf '\033[1;33m%s\033[0m\n' "$*"; }
die() { printf '\n\033[1;31mSTOP: %s\033[0m\n\n' "$*" >&2; exit 1; }

# ---------------------------------------------------------------- checks
[ "$(id -u)" = 0 ] || die "run this as root (you are $(id -un)). Type: exit   until the prompt shows root, then run it again."
cd "$APP" 2>/dev/null || die "folder $APP not found"
[ -f .env ] || die ".env is missing in $APP. Put it back first (never commit it to GitHub)."
command -v git >/dev/null || die "git is not installed. Run: apt install -y git"

# Node.js 20.9 or newer (Next.js 16 needs it). Root's own Node first, then the
# one the site user installed with nvm.
node_ok() { "$1" -e 'const [a,b]=process.versions.node.split(".").map(Number);process.exit(a>20||(a===20&&b>=9)?0:1)' 2>/dev/null; }
export NVM_DIR="/root/.nvm"
# shellcheck disable=SC1091
[ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh"
if ! { command -v node >/dev/null && node_ok node; }; then
  userbin=$(ls -d "/home/$SITE_USER/.nvm/versions/node/"v*/bin 2>/dev/null | sort -V | tail -1 || true)
  if [ -n "$userbin" ] && node_ok "$userbin/node"; then
    export PATH="$userbin:$PATH"
  else
    die "root needs Node.js 20.9 or newer (now: $(node -v 2>/dev/null || echo none)). Install Node 22, then run this again:
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash - && apt-get install -y nodejs"
  fi
fi
ok "Node $(node -v) ($(command -v node))"

# ---------------------------------------------------------------- 1. code
say "1/6 Getting the latest code from GitHub"
# Root owns the folder while it updates (npm runs install scripts as the
# folder's owner); it goes back to $SITE_USER at the end.
chown -R root:root "$APP"
# Give the folder back to the CloudPanel user (its file manager keeps working)
# however the script ends.
trap 'chown -R "$SITE_USER:$SITE_USER" "$APP" 2>/dev/null || true' EXIT
[ -d .git ] || { git init -q; ok "This folder had no git yet (it came from a zip); connected it to GitHub."; }
if git remote get-url origin >/dev/null 2>&1; then git remote set-url origin "$REPO"; else git remote add origin "$REPO"; fi
git fetch -q origin main || die "could not download from GitHub. Check the server's internet/DNS and try again."
cp .env "${HOME:-/root}/.env.$NAME.backup"
# The folder becomes exactly GitHub main. Edits made on the server are dropped;
# .env, node_modules, .next and uploads are not in git, so they stay.
git checkout -q -f -B main origin/main
git branch -q --set-upstream-to=origin/main main
[ -f .env ] || cp "${HOME:-/root}/.env.$NAME.backup" .env
ok "Code is now: $(git log --oneline -1)"
[ "${STOP_AFTER_CODE:-}" = 1 ] && exit 0

# ---------------------------------------------------------------- 2-4. build
say "2/6 Installing packages"
# npm ci first deletes node_modules, which the running site still uses, so it
# only runs when the packages (or Node.js) changed since the last update.
pkg_hash=$( { cat package-lock.json; node -v; } | sha256sum | cut -d' ' -f1)
if [ -d node_modules ] && [ "$(cat node_modules/.update-live-hash 2>/dev/null)" = "$pkg_hash" ]; then
  ok "Packages unchanged since the last update."
else
  npm ci --include=dev --no-audit --no-fund || npm install --include=dev --no-audit --no-fund
  echo "$pkg_hash" >node_modules/.update-live-hash
fi

say "3/6 Checking the server and the database"
db_url=$(grep -E '^DATABASE_URL=' .env | tail -1 | cut -d= -f2- | tr -d "\"' \r")
DB_HOST=$(printf '%s' "$db_url" | sed -E 's#^[^@]*@\[?([^]:/?]+).*#\1#')
DB_PORT=$(printf '%s' "$db_url" | sed -nE 's#^[^@]*@[^/?]*:([0-9]+)[/?].*#\1#p')
DB_PORT="${DB_PORT:-5432}"
db_up() {
  if command -v pg_isready >/dev/null; then pg_isready -q -h "$DB_HOST" -p "$DB_PORT"
  else (exec 3<>"/dev/tcp/$DB_HOST/$DB_PORT") 2>/dev/null; fi
}
case "$DB_HOST" in
  localhost | 127.0.0.1 | ::1)
    # Ubuntu runs PostgreSQL as postgresql@<version>-main. Out of the box it stays
    # down after a crash; this makes systemd start it again within seconds.
    if systemctl cat postgresql@.service >/dev/null 2>&1 && [ ! -f /etc/systemd/system/postgresql@.service.d/restart.conf ]; then
      mkdir -p /etc/systemd/system/postgresql@.service.d
      printf '[Service]\nRestart=on-failure\nRestartSec=5s\n' >/etc/systemd/system/postgresql@.service.d/restart.conf
      systemctl daemon-reload
      ok "PostgreSQL will now restart by itself if it ever crashes."
    fi
    if ! db_up; then
      warn "PostgreSQL is not running. Starting it..."
      systemctl start postgresql 2>/dev/null || true
      for _ in 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15; do db_up && break; sleep 2; done
      db_up || die "PostgreSQL does not start. Send the output of:  journalctl -u 'postgresql*' -n 40 --no-pager ; df -h /"
      ok "PostgreSQL started."
    fi
    ;;
  *) warn "The database is on another server ($DB_HOST); only checking that it answers." ;;
esac
# What may have crashed it: a full disk, the system running out of memory, or PostgreSQL errors.
disk=$(df -P / | awk 'NR==2 {gsub("%", "", $5); print $5}')
if [ "${disk:-0}" -ge 90 ]; then warn "Disk is ${disk}% full. A full disk stops PostgreSQL: delete old backups/logs soon."; else ok "Disk: ${disk}% used."; fi
free -m | awk '/^Mem:/ {printf "Memory: %s MB of %s MB in use, %s MB available.\n", $3, $2, $7}'
oom=$(journalctl -k --since "-7d" --no-pager 2>/dev/null | grep -iE "out of memory|oom-kill|killed process" | tail -3 || true)
[ -z "$oom" ] || { warn "In the last 7 days the server ran out of memory and killed processes:"; printf '%s\n' "$oom"; }
pglog=$( { journalctl -u 'postgresql*' --since "-7d" --no-pager 2>/dev/null || true; tail -n 3000 /var/log/postgresql/*.log 2>/dev/null || true; } | grep -E "PANIC|terminated by signal|was interrupted|too many clients|No space left|[Oo]ut of memory" | tail -5 || true)
[ -z "$pglog" ] || { warn "PostgreSQL reported problems recently (last lines):"; printf '%s\n' "$pglog"; }

npx prisma migrate deploy

# The build reads the database and bakes the pages, so check it answers first.
# The home page car list, /car-rental and the Car Rental menu show only car
# categories that are Published and "Show as a category card".
node <<'JS' || die "the site cannot read its database (the reason is just above). Fix that first; building now would publish pages without cars."
const fs = require("fs");
const line = fs.readFileSync(".env", "utf8").split(/\r?\n/).reverse().find((l) => /^DATABASE_URL=/.test(l));
if (line) process.env.DATABASE_URL = line.slice(13).trim().replace(/^["']|["']$/g, "");
const { PrismaClient } = require("@prisma/client");
const p = new PrismaClient();
Promise.all([
  p.vehicleCategory.findMany({ orderBy: { sortOrder: "asc" } }),
  p.vehicle.count({ where: { isPublished: true } }),
  p.package.count({ where: { isPublished: true } }),
  p.$queryRaw`SELECT count(*)::int AS used, current_setting('max_connections')::int AS max FROM pg_stat_activity`,
])
  .then(([cats, vehicles, packages, [conn]]) => {
    console.log(`  Database OK: ${vehicles} published vehicles, ${packages} published packages, ${conn.used} of ${conn.max} connections in use.`);
    if (conn.used > conn.max * 0.8) console.log(`  \x1b[33mPostgreSQL is close to its connection limit (${conn.max}). Stop sites that no longer run (the old demo) or raise max_connections.\x1b[0m`);
    console.log("  Car categories:");
    for (const c of cats) console.log(`    ${c.isPublished && c.listed ? "SHOWN " : "HIDDEN"}  ${c.slug}  (Published: ${c.isPublished ? "yes" : "no"}, Show as a category card: ${c.listed ? "yes" : "no"})`);
    if (!cats.some((c) => c.isPublished && c.listed))
      console.log("  \x1b[33mNo car category is shown, so the home page car list, /car-rental and the menu will have no cars.\n  Fix: Admin > Car categories > open each one > tick Published and Show as a category card > Save.\x1b[0m");
  })
  .catch((e) => {
    console.log("  " + String(e.message).split("\n").map((l) => l.trim()).filter(Boolean).slice(-3).join("\n  "));
    process.exitCode = 1;
  })
  .finally(() => p.$disconnect());
JS

say "4/6 Building the new version (the live site keeps running meanwhile)"
# Built into .next-new (next.config.js reads NEXT_DIST_DIR), so the live site in
# .next is untouched, and the build starts from fresh database results.
rm -rf .next-new
if ! NEXT_DIST_DIR=.next-new npm run build; then
  rm -rf .next-new
  git checkout -q -- tsconfig.json next-env.d.ts 2>/dev/null || true
  die "the build failed (the reason is above). Nothing changed: the live site still runs the previous version."
fi
# Next.js points these two files at the build folder; keep them as in git.
git checkout -q -- tsconfig.json next-env.d.ts 2>/dev/null || true

# ---------------------------------------------------------------- 5. run with root's PM2
say "5/6 Restarting the site (root's PM2)"
command -v pm2 >/dev/null || npm install -g pm2 --no-audit --no-fund

# Old setup: the site user's own PM2. Stop it and its @reboot entry, once.
if id "$SITE_USER" >/dev/null 2>&1; then
  su - "$SITE_USER" -c 'export NVM_DIR="$HOME/.nvm"; [ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh"; if command -v pm2 >/dev/null; then if pm2 describe boganti >/dev/null 2>&1; then pm2 delete boganti >/dev/null; pm2 save --force >/dev/null; echo "Stopped the old PM2 of the site user."; fi; pm2 kill >/dev/null 2>&1; fi' 2>/dev/null || true
  if crontab -u "$SITE_USER" -l 2>/dev/null | grep -q 'pm2 resurrect'; then
    crontab -u "$SITE_USER" -l | grep -v 'pm2 resurrect' | crontab -u "$SITE_USER" -
    ok "Removed the site user's @reboot PM2 entry."
  fi
fi

PORT=$(grep -E '^PORT=' .env | tail -1 | cut -d= -f2 | tr -d "\"' \r")
PORT="${PORT:-3142}"
port_pid() { ss -ltnp "sport = :$PORT" 2>/dev/null | grep -o 'pid=[0-9]*' | head -1 | cut -d= -f2; }
# Anything else still holding the port is the old site: stop it.
pid=$(port_pid || true)
if [ -n "$pid" ] && [ "$(ps -o user= -p "$pid" | tr -d ' ')" != root ]; then
  kill "$pid" 2>/dev/null || true
  sleep 2
  ok "Stopped the old site process on port $PORT (pid $pid)."
fi

# Swap in the new build. The resized-image cache carries over; .next-old stays
# until the new version answers, to go back to it if it does not.
if [ -d .next/cache/images ]; then mkdir -p .next-new/cache && rm -rf .next-new/cache/images && mv .next/cache/images .next-new/cache/; fi
rm -rf .next-old
[ -d .next ] && mv .next .next-old
mv .next-new .next
if pm2 describe "$NAME" >/dev/null 2>&1; then pm2 reload "$NAME" --update-env; else pm2 start ecosystem.config.js; fi
pm2 save >/dev/null
# Start root's PM2 (and the site) after a reboot.
systemctl is-enabled pm2-root >/dev/null 2>&1 || pm2 startup systemd -u root --hp /root >/dev/null

# ---------------------------------------------------------------- 6. check
say "6/6 Checking"
health() {
  code=""
  for _ in 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15; do
    code=$(curl -s -o /dev/null -w '%{http_code}' "http://127.0.0.1:$PORT/api/health" || true)
    [ "$code" = 200 ] && return 0
    sleep 2
  done
  return 1
}
if ! health; then
  if [ -d .next-old ]; then
    warn "The new version does not answer (got '$code'). Going back to the previous version..."
    rm -rf .next-failed
    mv .next .next-failed
    mv .next-old .next
    if [ -d .next-failed/cache/images ]; then mkdir -p .next/cache && mv .next-failed/cache/images .next/cache/; fi
    pm2 reload "$NAME" --update-env >/dev/null
    health && die "the new version did not start, so the PREVIOUS version runs again. Send the output of:  pm2 logs $NAME --lines 80 --nostream"
  fi
  die "the site does not answer on port $PORT (got '$code'). Send the output of:  pm2 logs $NAME --lines 80 --nostream"
fi
rm -rf .next-old .next-failed
pid=$(port_pid || true)
owner=$( { [ -n "$pid" ] && ps -o user= -p "$pid"; } 2>/dev/null | tr -d ' ' || true)
[ "$owner" = root ] || die "port $PORT answers, but from a process of '$owner' (pid $pid), not root's PM2. Run: kill $pid   then run this script again."
pm2 status "$NAME"
if curl -s "http://127.0.0.1:$PORT/car-rental" | grep -q 'id="all-cars"'; then
  ok "Checked: /car-rental shows the car list."
else
  warn "/car-rental shows no car list. Check the car category lines under step 3."
fi

ok "Done. boganti.com now runs $(git log --oneline -1), with root's PM2."
