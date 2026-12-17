// PM2 process file. Start it as the CloudPanel site user (never root):
//   pm2 start ecosystem.config.js && pm2 save
// One instance only: the booking rate limiter and the page cache live in memory.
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
        PORT: process.env.PORT || 3140,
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
