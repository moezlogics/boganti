#!/usr/bin/env bash
# =============================================================================
#  Boganti: one-time server setup
#
#  Run it once, after uploading the code and the .env file:
#
#      cd /home/adca-boganti/htdocs/boganti.adca.pk
#      bash setup.sh
#
#  Run it as root (recommended): root is only used to create the PostgreSQL
#  user and database (and to install PostgreSQL if it is missing). Everything
#  else runs as the site user. Run as the site user, it works too once the
#  database exists, or if you know the PostgreSQL admin password.
#
#  What it does, in order:
#    1. asks for the database password (the one in DATABASE_URL in .env)
#    2. creates the PostgreSQL user and database from DATABASE_URL
#    3. installs packages and creates the tables
#    4. makes the admins listed in .env (ADMIN_1_..., ADMIN_2_...) the only
#       active admin accounts
#    5. loads all site content (vehicles, tours, pages, texts, Arabic, blog)
#    6. builds the site, starts it with PM2 and makes it start after a reboot
#    7. checks the site answers, then deletes this script
#
#  If a step fails, nothing is deleted: fix the problem it names and run
#  `bash setup.sh` again. It is safe to run again.
# =============================================================================
set -Eeuo pipefail

APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SCRIPT="$APP_DIR/$(basename "${BASH_SOURCE[0]}")"
cd "$APP_DIR"

# ---------------------------------------------------------------- output ----
if [[ -t 1 ]]; then B=$'\e[1m'; G=$'\e[32m'; R=$'\e[31m'; Y=$'\e[33m'; N=$'\e[0m'; else B="" G="" R="" Y="" N=""; fi
step() { printf '\n%s==> %s%s\n' "$B" "$*" "$N"; }
ok()   { printf '  %s✓%s %s\n' "$G" "$N" "$*"; }
warn() { printf '  %s!%s %s\n' "$Y" "$N" "$*"; }
die()  {
  trap - ERR
  printf '\n%s✗ %s%s\n' "$R" "$*" "$N" >&2
  printf '  Setup stopped. Nothing was deleted: fix the problem above, then run  bash setup.sh  again.\n' >&2
  exit 1
}
on_err() { die "Unexpected error on line $1: $2"; }
trap 'on_err "$LINENO" "$BASH_COMMAND"' ERR

# ------------------------------------------------------------- .env file ----
env_get() { # value of KEY in .env, without quotes (last line wins)
  local line
  line=$(grep -E "^[[:space:]]*$1[[:space:]]*=" .env | tail -n 1 | tr -d '\r' || true)
  [[ -n $line ]] || return 0
  line=${line#*=}
  line="${line#"${line%%[![:space:]]*}"}"
  line="${line%"${line##*[![:space:]]}"}"
  if [[ ${#line} -ge 2 && ( ( $line == \"*\" ) || ( $line == \'*\' ) ) ]]; then line=${line:1:${#line}-2}; fi
  printf '%s' "$line"
}

env_set() { # replace KEY="VALUE" in .env (or add it)
  local tmp
  tmp=$(mktemp "$APP_DIR/.env.XXXXXX")
  ENV_KEY="$1" ENV_LINE="$1=\"$2\"" awk '
    BEGIN { done = 0 }
    $0 ~ ("^[[:space:]]*" ENVIRON["ENV_KEY"] "[[:space:]]*=") { if (!done) { print ENVIRON["ENV_LINE"]; done = 1 }; next }
    { print }
    END { if (!done) print ENVIRON["ENV_LINE"] }' .env > "$tmp"
  chmod 600 "$tmp"
  mv "$tmp" .env
}

urlencode() { # percent-encode everything except A-Z a-z 0-9 - . _ ~
  local b out=""
  for b in $(printf '%s' "$1" | od -An -v -tx1); do
    case $b in
      3[0-9] | 4[1-9a-f] | 5[0-9a] | 6[1-9a-f] | 7[0-9a] | 2d | 2e | 5f | 7e) out+=$(printf "\\x$b") ;;
      *) out+="%${b^^}" ;;
    esac
  done
  printf '%s' "$out"
}
urldecode() { printf '%b' "${1//%/\\x}"; }
sql_lit()   { printf "'%s'" "${1//\'/\'\'}"; }
sql_ident() { printf '"%s"' "${1//\"/\"\"}"; }

# --------------------------------------------------------------- checks -----
preflight() {
  step "Checking the upload"
  [[ -f .env ]] || die ".env is missing. Upload the prepared .env file into $APP_DIR first."
  [[ -f package.json && -d prisma && -d app ]] || die "This folder does not look like the Boganti code. Upload and extract the code into $APP_DIR."
  [[ -t 0 ]] || die "Run this in an SSH terminal: it needs to ask for the database password."
  [[ -r .env && -w .env && -w $APP_DIR ]] || die "$(id -un) cannot write to $APP_DIR or .env. Run setup.sh as root."
  sed -i 's/\r$//' .env   # in case .env was edited on Windows

  if [[ $APP_DIR =~ ^/home/([^/]+)/ ]]; then SITE_USER=${BASH_REMATCH[1]}; else SITE_USER=$(stat -c %U "$APP_DIR"); fi
  id "$SITE_USER" >/dev/null 2>&1 || die "Site user '$SITE_USER' does not exist. Create the Node.js site in CloudPanel first."
  if [[ $EUID -ne 0 && $(id -un) != "$SITE_USER" ]]; then
    die "Run this as root or as the site user '$SITE_USER', not as $(id -un)."
  fi
  ok "Site folder: $APP_DIR (site user: $SITE_USER)"

  local missing=() k
  for k in DATABASE_URL JWT_SECRET IP_HASH_SALT NEXT_PUBLIC_SITE_URL ADMIN_1_EMAIL ADMIN_1_PASSWORD; do
    [[ -n $(env_get "$k") ]] || missing+=("$k")
  done
  [[ ${#missing[@]} -eq 0 ]] || die "These are empty in .env: ${missing[*]}"
  local jwt pw
  jwt=$(env_get JWT_SECRET)
  [[ ${#jwt} -ge 32 && $jwt != CHANGE_ME* ]] || die "JWT_SECRET in .env must be a random string of at least 32 characters."
  pw=$(env_get ADMIN_1_PASSWORD)
  [[ ${#pw} -ge 10 && $pw != CHANGE_ME* ]] || die "ADMIN_1_PASSWORD in .env must be at least 10 characters."
  PORT=$(env_get PORT); PORT=${PORT:-3141}
  [[ $PORT =~ ^[0-9]+$ ]] || die "PORT in .env must be a number."
  SITE_URL=$(env_get NEXT_PUBLIC_SITE_URL); SITE_URL=${SITE_URL%/}
  ok ".env has everything (site: $SITE_URL, port: $PORT)"

  local mem
  mem=$(awk '/^(MemAvailable|SwapFree):/ { s += $2 } END { print int(s / 1024) }' /proc/meminfo 2>/dev/null || echo 0)
  if [[ $mem -gt 0 && $mem -lt 1500 ]]; then
    warn "Only ${mem} MB of free memory and swap. The build needs about 2 GB; add swap if it fails."
  fi
}

# ------------------------------------------------------------- database -----
parse_db_url() {
  local url re
  url=$(env_get DATABASE_URL)
  re='^postgres(ql)?://([^:/@]+):(.*)@([^@/:?]+)(:([0-9]+))?/([^?]+)(\?.*)?$'
  [[ $url =~ $re ]] || die "DATABASE_URL in .env must look like postgresql://USER:PASSWORD@127.0.0.1:5432/DATABASE?schema=public"
  DB_USER=${BASH_REMATCH[2]}
  DB_PASS_RAW=${BASH_REMATCH[3]}
  DB_HOST=${BASH_REMATCH[4]}
  DB_PORT=${BASH_REMATCH[6]:-5432}
  DB_NAME=${BASH_REMATCH[7]}
  DB_QUERY=${BASH_REMATCH[8]:-?schema=public}
  DB_PASS=$(urldecode "$DB_PASS_RAW")
  [[ $DB_USER =~ ^[A-Za-z0-9_-]{1,63}$ && $DB_NAME =~ ^[A-Za-z0-9_-]{1,63}$ ]] ||
    die "Use only letters, numbers, _ and - for the database user and database name in DATABASE_URL."
}

ask_db_password() {
  step "Database password"
  local typed again tries=0
  if [[ -z $DB_PASS || $DB_PASS == CHANGE_ME* ]]; then
    echo "  DATABASE_URL in .env has no password yet. Choose one for database user '$DB_USER'."
    while :; do
      read -rsp "  New database password: " typed; echo
      read -rsp "  Type it again: " again; echo
      if [[ $typed != "$again" ]]; then warn "The two passwords are different. Try again."; continue; fi
      if [[ ${#typed} -lt 12 ]]; then warn "Use at least 12 characters."; continue; fi
      break
    done
  else
    while :; do
      read -rsp "  Password of database user '$DB_USER' (the one in DATABASE_URL in .env): " typed; echo
      [[ $typed == "$DB_PASS" || $typed == "$DB_PASS_RAW" ]] && break
      tries=$((tries + 1))
      [[ $tries -lt 3 ]] || die "That password does not match DATABASE_URL in .env."
      warn "That does not match the password in .env. Try again."
    done
  fi
  DB_PASS=$typed
  local enc
  enc=$(urlencode "$typed")
  if [[ $enc != "$DB_PASS_RAW" ]]; then
    env_set DATABASE_URL "postgresql://$DB_USER:$enc@$DB_HOST:$DB_PORT/$DB_NAME$DB_QUERY"
    ok "Password saved in DATABASE_URL (special characters encoded)"
  fi
  ok "Password confirmed"
}

is_local_db() { [[ $DB_HOST == 127.0.0.1 || $DB_HOST == localhost || $DB_HOST == ::1 ]]; }

pg_try() { # pg_try DATABASE SQL: run as the app's database user, over TCP
  LC_ALL=C PGPASSWORD="$DB_PASS" PGCONNECT_TIMEOUT=5 \
    psql -X -q -t -A -v ON_ERROR_STOP=1 -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$1" -c "$2" 2>&1
}

choose_pg_admin() {
  if [[ $EUID -eq 0 ]] && is_local_db && id postgres >/dev/null 2>&1; then PG_ADMIN=root; return; fi
  if is_local_db && sudo -n -u postgres true 2>/dev/null; then PG_ADMIN=sudo; return; fi
  echo "  Creating the database user and database needs PostgreSQL admin rights."
  read -rsp "  Password of the PostgreSQL admin user 'postgres' (leave empty to stop): " PG_ADMIN_PASS; echo
  [[ -n $PG_ADMIN_PASS ]] || die "Log in as root and run  bash setup.sh  again: as root it creates the database without that password."
  PG_ADMIN=password
}

pg_admin() { # SQL on stdin, run with PostgreSQL admin rights
  case $PG_ADMIN in
    root) (cd / && LC_ALL=C runuser -u postgres -- psql -X -q -t -A -v ON_ERROR_STOP=1 -p "$DB_PORT" -d postgres) ;;
    sudo) (cd / && LC_ALL=C sudo -n -u postgres psql -X -q -t -A -v ON_ERROR_STOP=1 -p "$DB_PORT" -d postgres) ;;
    password) LC_ALL=C PGPASSWORD="$PG_ADMIN_PASS" psql -X -q -t -A -v ON_ERROR_STOP=1 -h "$DB_HOST" -p "$DB_PORT" -U postgres -d postgres ;;
  esac
}

setup_postgres() {
  step "PostgreSQL user and database"
  if ! command -v psql >/dev/null 2>&1; then
    if is_local_db && [[ $EUID -eq 0 ]]; then
      warn "PostgreSQL is not installed on this server."
      local yn
      read -rp "  Install it now (apt-get install postgresql)? [y/N] " yn
      [[ $yn == [yY]* ]] || die "PostgreSQL is needed. Install it, then run setup.sh again."
      DEBIAN_FRONTEND=noninteractive apt-get update -q
      DEBIAN_FRONTEND=noninteractive apt-get install -y -q postgresql
      ok "PostgreSQL installed"
    else
      die "PostgreSQL is not installed. Run setup.sh as root so it can install it, or run: apt-get install postgresql"
    fi
  fi
  if is_local_db && [[ $EUID -eq 0 ]] && command -v systemctl >/dev/null 2>&1; then
    systemctl is-active --quiet postgresql || systemctl enable --now postgresql
  fi

  local out
  if out=$(pg_try "$DB_NAME" "select 1"); then
    ok "Database '$DB_NAME' already exists and user '$DB_USER' can sign in"
    return
  fi
  if [[ $out == *"Connection refused"* || $out == *"timeout expired"* || $out == *"could not translate host"* || $out == *"No such file"* ]]; then
    die "Cannot reach PostgreSQL at $DB_HOST:$DB_PORT. Is it running? ($out)"
  fi
  if [[ $out == *"database \"$DB_NAME\" does not exist"* ]] && pg_try postgres "CREATE DATABASE $(sql_ident "$DB_NAME")" >/dev/null; then
    ok "Created database '$DB_NAME'"
    return
  fi

  choose_pg_admin
  local role_exists db_exists
  role_exists=$(pg_admin <<< "SELECT 1 FROM pg_roles WHERE rolname = $(sql_lit "$DB_USER");") || die "Could not connect to PostgreSQL as admin."
  if [[ $role_exists != 1 ]]; then
    pg_admin <<< "CREATE ROLE $(sql_ident "$DB_USER") LOGIN PASSWORD $(sql_lit "$DB_PASS");" >/dev/null
    ok "Created database user '$DB_USER'"
  elif ! pg_try postgres "select 1" >/dev/null; then
    warn "Database user '$DB_USER' already exists, but with a different password."
    local yn
    read -rp "  Change its password to the one in .env? [y/N] " yn
    [[ $yn == [yY]* ]] || die "Put the existing password of '$DB_USER' in DATABASE_URL, or allow the change."
    pg_admin <<< "ALTER ROLE $(sql_ident "$DB_USER") WITH LOGIN PASSWORD $(sql_lit "$DB_PASS");" >/dev/null
    ok "Updated the password of database user '$DB_USER'"
  else
    ok "Database user '$DB_USER' already exists"
  fi

  db_exists=$(pg_admin <<< "SELECT 1 FROM pg_database WHERE datname = $(sql_lit "$DB_NAME");")
  if [[ $db_exists != 1 ]]; then
    pg_admin <<< "CREATE DATABASE $(sql_ident "$DB_NAME") OWNER $(sql_ident "$DB_USER") ENCODING 'UTF8' TEMPLATE template0;" >/dev/null
    ok "Created database '$DB_NAME'"
  else
    pg_admin <<SQL >/dev/null
GRANT ALL PRIVILEGES ON DATABASE $(sql_ident "$DB_NAME") TO $(sql_ident "$DB_USER");
\connect $(sql_ident "$DB_NAME")
GRANT ALL ON SCHEMA public TO $(sql_ident "$DB_USER");
SQL
    ok "Database '$DB_NAME' already existed: gave '$DB_USER' full rights on it"
  fi

  out=$(pg_try "$DB_NAME" "select 1") || die "User '$DB_USER' still cannot sign in to '$DB_NAME': $out"
  ok "User '$DB_USER' can sign in to '$DB_NAME'"
}

fix_ownership() {
  [[ $EUID -eq 0 ]] || return 0
  local group
  group=$(id -gn "$SITE_USER")
  chown -R "$SITE_USER:$group" "$APP_DIR"
  chmod 600 .env
  ok "Files belong to $SITE_USER"
}

# ------------------------------------------------- app (as the site user) ---
load_node() {
  if ! command -v node >/dev/null 2>&1 || ! command -v npm >/dev/null 2>&1; then
    export NVM_DIR="${NVM_DIR:-$HOME/.nvm}"
    if [[ -s $NVM_DIR/nvm.sh ]]; then
      # CloudPanel installs Node.js with nvm for the site user; nvm does not
      # work under strict mode, so it is loaded with the checks paused.
      trap - ERR
      set +eEu
      . "$NVM_DIR/nvm.sh"
      command -v node >/dev/null 2>&1 || nvm use --silent default >/dev/null 2>&1 || nvm use --silent node >/dev/null 2>&1
      set -eEu
      trap 'on_err "$LINENO" "$BASH_COMMAND"' ERR
    fi
  fi
  command -v node >/dev/null 2>&1 || die "Node.js was not found for $(id -un). Create the site in CloudPanel as a Node.js site (Node.js 22)."
  local v
  v=$(node -p 'process.versions.node')
  node -e 'const [a,b]=process.versions.node.split(".").map(Number); process.exit(a>20||(a===20&&b>=9)?0:1)' ||
    die "Node.js $v is too old. Choose Node.js 22 for this site in CloudPanel."
  ok "Node.js $v, npm $(npm -v)"
}

http_status() {
  node -e 'fetch(process.argv[1],{redirect:"manual",signal:AbortSignal.timeout(20000)}).then(r=>console.log(r.status)).catch(()=>console.log(0))' "$1"
}

setup_marker() { # "get" prints how many times setup finished; "set" records it
  node -e '
    const { PrismaClient } = require("@prisma/client");
    const p = new PrismaClient();
    const where = { entity: "system", action: "setup" };
    const job = process.argv[1] === "set"
      ? p.auditLog.create({ data: { ...where, userEmail: "server", summary: "First-time server setup finished" } }).then(() => "1")
      : p.auditLog.count({ where }).then(String);
    job.then((v) => { console.log(v); return p.$disconnect(); }).catch((e) => { console.error(e.message); process.exit(1); });
  ' "$1"
}

app_phase() {
  step "Node.js"
  load_node
  PORT=$(env_get PORT); PORT=${PORT:-3141}
  SITE_URL=$(env_get NEXT_PUBLIC_SITE_URL); SITE_URL=${SITE_URL%/}

  step "Uploads folder"
  local upload_dir src
  upload_dir=$(env_get UPLOAD_DIR)
  upload_dir=${upload_dir:-$APP_DIR/storage/uploads}
  mkdir -p "$upload_dir" "$APP_DIR/logs"
  for src in "$APP_DIR/storage/uploads" "$APP_DIR/uploads"; do
    [[ -d $src ]] || continue
    [[ $(cd "$src" && pwd -P) != $(cd "$upload_dir" && pwd -P) ]] || continue
    if [[ -n $(find "$src" -type f -print -quit) ]]; then
      cp -Rn "$src/." "$upload_dir/"
      ok "Copied the files from ${src#"$APP_DIR"/} into $upload_dir"
    fi
  done
  ok "Uploads are kept in $upload_dir ($(find "$upload_dir" -type f | wc -l) files)"

  step "Installing packages (takes a few minutes)"
  npm ci --include=dev --no-audit --no-fund ||
    { warn "npm ci failed (often an older npm on the server); trying npm install"; npm install --include=dev --no-audit --no-fund; }
  ok "Packages installed"

  step "Database tables"
  npx prisma migrate deploy
  ok "Tables are up to date"

  step "Admin sign-ins (from .env)"
  npx tsx scripts/sync-admins.ts

  step "Site content"
  if [[ $(setup_marker get) != 0 ]]; then
    ok "Skipped: this database was set up before, so the content there is kept as it is"
  else
    npx tsx prisma/seed.ts
    ok "All site content loaded"
  fi

  step "Building the site (takes a few minutes)"
  npm run build || die "The build failed (see above). If it says 'heap out of memory', add swap to the server and run setup.sh again."
  ok "Build finished"

  step "Starting the site with PM2"
  if ! command -v pm2 >/dev/null 2>&1; then
    npm install -g pm2@latest --no-audit --no-fund || die "Could not install PM2. Ask root to run: npm install -g pm2"
  fi
  if command -v ss >/dev/null 2>&1 && [[ -n $(ss -ltnH "( sport = :$PORT )" 2>/dev/null) ]]; then
    [[ -n $(pm2 pid boganti 2>/dev/null | tr -d '0[:space:]') ]] ||
      die "Port $PORT is already used by another program. Free it, or change PORT in .env and the app port in CloudPanel."
  fi
  pm2 startOrReload ecosystem.config.js --update-env
  pm2 save
  ok "Running in PM2 as 'boganti' on port $PORT"

  local node_bin
  node_bin=$(dirname "$(command -v node)")
  if ! crontab -l 2>/dev/null | grep -q 'pm2 resurrect'; then
    { crontab -l 2>/dev/null || true
      echo "PATH=$node_bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"
      echo "@reboot pm2 resurrect > /dev/null 2>&1"
    } | crontab -
    ok "The site starts again by itself after a server reboot (crontab of $(id -un))"
  else
    ok "Restart after reboot is already set up"
  fi

  step "Checking the site"
  local i code path failed=0
  for i in $(seq 1 60); do
    [[ $(http_status "http://127.0.0.1:$PORT/api/health") == 200 ]] && break
    sleep 2
  done
  [[ $(http_status "http://127.0.0.1:$PORT/api/health") == 200 ]] ||
    { pm2 logs boganti --lines 40 --nostream || true; die "The site did not start (log above)."; }
  ok "Health check: database connected"
  for path in / /car-rental /luxury-cars /travel-packages /airport-transfers /desert-safari /booking /blog /admin/login /sitemap.xml /robots.txt; do
    code=$(http_status "http://127.0.0.1:$PORT$path")
    if [[ $code == 200 ]]; then ok "$path"; else warn "$path answered $code"; failed=1; fi
  done
  [[ $failed == 0 ]] || { pm2 logs boganti --lines 40 --nostream || true; die "Some pages did not load (log above)."; }

  code=$(http_status "$SITE_URL/api/health")
  if [[ $code == 200 ]]; then
    ok "$SITE_URL answers from the internet"
  else
    warn "$SITE_URL does not answer yet ($code). The app itself works; check the domain's DNS, SSL and app port ($PORT) in CloudPanel."
  fi

  setup_marker set >/dev/null
}

# ------------------------------------------------------------------ main ----
main() {
  if [[ ${1:-} == --app-phase ]]; then
    app_phase
    return
  fi

  printf '%sBoganti setup%s\n' "$B" "$N"
  preflight
  parse_db_url
  ask_db_password
  setup_postgres

  if [[ $EUID -eq 0 ]]; then
    fix_ownership
    # Everything from here on runs as the site user, so it owns every file.
    runuser -l "$SITE_USER" -c "cd $(printf '%q' "$APP_DIR") && bash $(printf '%q' "$SCRIPT") --app-phase" || exit 1
  else
    chmod 600 .env
    app_phase
  fi

  rm -f -- "$SCRIPT"
  trap - ERR
  printf '\n%s%s✓ Boganti is live.%s\n' "$B" "$G" "$N"
  printf '  Site:     %s\n' "$SITE_URL"
  printf '  Admin:    %s/admin  (sign in with ADMIN_1_EMAIL and ADMIN_1_PASSWORD from .env)\n' "$SITE_URL"
  printf '  Logs:     pm2 logs boganti   (as %s)\n' "$SITE_USER"
  printf '  setup.sh has deleted itself. To change admins later: edit .env, then  npm run admins:sync\n'
  if [[ $(env_get NOINDEX) == 1 ]]; then
    printf '  %sNote:%s NOINDEX=1 in .env keeps search engines away. Remove it (and rebuild) when this becomes the real domain.\n' "$Y" "$N"
  fi
}

main "$@"
