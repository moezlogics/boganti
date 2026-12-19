#!/usr/bin/env bash
# Update boganti.com to the latest code on GitHub (main).
#
# Run it as the site user, every time you want to update the live site:
#   su - boganti
#   bash ~/update-boganti.sh
#
# What it does: makes the site folder an exact copy of GitHub main (works even
# when the folder came from a zip and has no git yet), installs packages,
# applies database migrations, builds, restarts PM2 and checks the result.
# Kept as they are: .env, the uploads folder and the database content.
set -eo pipefail

APP="${APP:-/home/boganti/htdocs/boganti.com}"
SITE_USER="${SITE_USER:-boganti}"
REPO="https://github.com/moezlogics/boganti.git"
NAME="boganti"

say() { printf '\n\033[1;33m==> %s\033[0m\n' "$*"; }
ok() { printf '\033[1;32m%s\033[0m\n' "$*"; }
die() { printf '\n\033[1;31mSTOP: %s\033[0m\n\n' "$*" >&2; exit 1; }

# ---------------------------------------------------------------- checks
[ "$(id -un)" = "$SITE_USER" ] || die "run this as the $SITE_USER user, not $(id -un). First: su - $SITE_USER"
cd "$APP" 2>/dev/null || die "folder $APP not found"
[ -f .env ] || die ".env is missing in $APP. Put it back first (never commit it to GitHub)."
other=$(find "$APP" -xdev ! -user "$SITE_USER" -print -quit 2>/dev/null || true)
[ -z "$other" ] || die "some files belong to another user (e.g. $other). As root run:
  chown -R $SITE_USER:$SITE_USER $APP
then run this script again as $SITE_USER."

export NVM_DIR="$HOME/.nvm"
# shellcheck disable=SC1091
[ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh"
command -v node >/dev/null || die "node is not installed for $SITE_USER (see docs/DEPLOY.md)"
command -v git >/dev/null || die "git is not installed. As root: apt install -y git"

# ---------------------------------------------------------------- 1. code
say "1/6 Getting the latest code from GitHub"
[ -d .git ] || { git init -q; ok "This folder had no git yet (it came from a zip); connected it to GitHub."; }
if git remote get-url origin >/dev/null 2>&1; then git remote set-url origin "$REPO"; else git remote add origin "$REPO"; fi
git fetch -q origin main || die "could not download from GitHub. Check the server's internet/DNS and try again."
cp .env "$HOME/.env.$NAME.backup"
# The folder becomes exactly GitHub main. Edits made on the server are dropped;
# .env, node_modules, .next and uploads are not in git, so they stay.
git checkout -q -f -B main origin/main
git branch -q --set-upstream-to=origin/main main
[ -f .env ] || cp "$HOME/.env.$NAME.backup" .env
ok "Code is now: $(git log --oneline -1)"
[ "${STOP_AFTER_CODE:-}" = 1 ] && exit 0

# ---------------------------------------------------------------- 2-4. build
say "2/6 Installing packages"
npm ci --include=dev --no-audit --no-fund || npm install --include=dev --no-audit --no-fund

say "3/6 Updating the database (new tables/columns only; your data stays)"
npx prisma migrate deploy

say "4/6 Building the site"
npm run build

# ---------------------------------------------------------------- 5. restart
say "5/6 Restarting the site"
command -v pm2 >/dev/null || die "pm2 is not installed for $SITE_USER. Install: npm i -g pm2"
if pm2 describe "$NAME" >/dev/null 2>&1; then pm2 reload "$NAME" --update-env; else pm2 start ecosystem.config.js; fi
pm2 save >/dev/null

# ---------------------------------------------------------------- 6. check
say "6/6 Checking"
PORT=$(grep -E '^PORT=' .env | tail -1 | cut -d= -f2 | tr -d "\"' \r")
PORT="${PORT:-3142}"
if command -v ss >/dev/null && ss -ltn 2>/dev/null | grep -q ":$PORT " && ! ss -ltnp 2>/dev/null | grep ":$PORT " | grep -q 'users:'; then
  die "port $PORT is used by a program of another user (often PM2 started as root), so the old site keeps running. As root run:
  pm2 delete $NAME; pm2 save
then run this script again as $SITE_USER."
fi
for _ in 1 2 3 4 5 6 7 8 9 10; do
  code=$(curl -s -o /dev/null -w '%{http_code}' "http://127.0.0.1:$PORT/api/health" || true)
  [ "$code" = 200 ] && break
  sleep 2
done
[ "$code" = 200 ] || die "the site does not answer on port $PORT (got '$code'). See: pm2 logs $NAME --lines 50"
ok "Done. boganti.com now runs $(git log --oneline -1)."
