const os = require("node:os");
const createNextIntlPlugin = require("next-intl/plugin");

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  // scripts/update-live.sh builds into .next-new while the live site keeps running
  // from .next, then swaps the folders. A failed build never touches the live site.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  experimental: {
    // Build workers (Next's default is one per CPU core minus one). Each opens its own
    // database connections and memory, which on a big server exhausted PostgreSQL.
    cpus: Math.max(1, Math.min(4, os.availableParallelism() - 1)),
  },
  images: {
    formats: ["image/avif", "image/webp"],
    deviceSizes: [420, 640, 828, 1080, 1280, 1600, 1920],
    imageSizes: [64, 128, 256, 384],
    minimumCacheTTL: 60 * 60 * 24 * 30,
  },
  async headers() {
    const security = [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "X-Frame-Options", value: "SAMEORIGIN" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
    ];
    const longCache = [{ key: "Cache-Control", value: "public, max-age=2592000, immutable" }];
    return [
      { source: "/:path*", headers: security },
      { source: "/uploads/:all*", headers: longCache },
      { source: "/media/:all*", headers: longCache },
      { source: "/videos/:all*", headers: longCache },
      { source: "/admin/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
      { source: "/api/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex" }] },
    ];
  },
};

module.exports = withNextIntl(nextConfig);
