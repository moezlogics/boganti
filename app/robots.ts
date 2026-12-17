import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/url";

export default function robots(): MetadataRoute.Robots {
  const isProd = process.env.NODE_ENV === "production" && process.env.NOINDEX !== "1";
  return {
    rules: isProd ? [{ userAgent: "*", allow: "/", disallow: ["/admin", "/api/", "/booking?", "/compare?"] }] : [{ userAgent: "*", disallow: "/" }],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
