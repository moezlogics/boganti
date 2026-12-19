// PM2 process file. On the server it runs under root's PM2, started by
// scripts/update-live.sh (or by hand, as root: pm2 startOrReload ecosystem.config.js && pm2 save)
// One instance only: the booking rate limiter and the page cache live in memory.
//
// The port comes from PORT in .env (default 3142). Next.js does not read PORT
// from .env itself, so it is passed here. Only PORT is read: everything else
// stays in .env, which Next.js loads at start, so editing .env and running
// `pm2 restart boganti` is enough.
const { existsSync, readFileSync } = require("node:fs");
const { join } = require("node:path");

function portFromEnvFile() {
  const file = join(__dirname, ".env");
  if (!existsSync(file)) return undefined;
  const m = readFileSync(file, "utf8").match(/^\s*PORT\s*=\s*["']?(\d+)["']?\s*$/m);
  return m ? m[1] : undefined;
}

module.exports = {
  apps: [
    {
      name: "boganti",
      cwd: __dirname,
      script: "node_modules/next/dist/bin/next",
      args: "start",
      instances: 1,
      exec_mode: "fork",
      env: {
        NODE_ENV: "production",
        PORT: portFromEnvFile() || process.env.PORT || 3142,
      },
      max_memory_restart: "900M",
      error_file: "./logs/err.log",
      out_file: "./logs/out.log",
      log_date_format: "YYYY-MM-DD HH:mm:ss Z",
      merge_logs: true,
      kill_timeout: 5000,
      listen_timeout: 15000,
      max_restarts: 10,
      min_uptime: "10s",
    },
  ],
};
