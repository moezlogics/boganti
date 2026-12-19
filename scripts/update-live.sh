#!/usr/bin/env bash
# Update boganti.com to the latest code on GitHub (main). Run it as ROOT:
#
#   bash /root/update-boganti.sh
#
# What it does: makes the site folder an exact copy of GitHub main (works even
# when the folder came from a zip and has no git yet), installs packages,
# applies database migrations, builds, and runs the site with root's PM2
# (starting it after a reboot too). Kept as they are: .env, the uploads
# folder and the database content.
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
npm ci --include=dev --no-audit --no-fund || npm install --include=dev --no-audit --no-fund

say "3/6 Updating the database (new tables/columns only; your data stays)"
npx prisma migrate deploy

say "4/6 Building the site"
npm run build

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

if pm2 describe "$NAME" >/dev/null 2>&1; then pm2 reload "$NAME" --update-env; else pm2 start ecosystem.config.js; fi
pm2 save >/dev/null
# Start root's PM2 (and the site) after a reboot.
systemctl is-enabled pm2-root >/dev/null 2>&1 || pm2 startup systemd -u root --hp /root >/dev/null

# Give the folder back to the CloudPanel user (its file manager keeps working).
chown -R "$SITE_USER:$SITE_USER" "$APP" 2>/dev/null || true

# ---------------------------------------------------------------- 6. check
say "6/6 Checking"
code=""
for _ in 1 2 3 4 5 6 7 8 9 10; do
  code=$(curl -s -o /dev/null -w '%{http_code}' "http://127.0.0.1:$PORT/api/health" || true)
  [ "$code" = 200 ] && break
  sleep 2
done
[ "$code" = 200 ] || die "the site does not answer on port $PORT (got '$code'). See: pm2 logs $NAME --lines 50"
pid=$(port_pid || true)
owner=$( { [ -n "$pid" ] && ps -o user= -p "$pid"; } 2>/dev/null | tr -d ' ' || true)
[ "$owner" = root ] || die "port $PORT answers, but from a process of '$owner' (pid $pid), not root's PM2. Run: kill $pid   then run this script again."
pm2 status "$NAME"
ok "Done. boganti.com now runs $(git log --oneline -1), with root's PM2."
