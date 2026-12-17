import { createHash } from "crypto";
import type { NextRequest } from "next/server";

/** Visitor IP as Cloudflare or the proxy reports it. */
export function clientIp(req: NextRequest): string {
  return (req.headers.get("cf-connecting-ip") || req.headers.get("x-forwarded-for") || req.headers.get("x-real-ip") || "").split(",")[0].trim();
}

/** One-way hash so we can rate-limit and spot spam without storing raw IPs. */
export function hashIp(ip: string): string | null {
  if (!ip) return null;
  const salt = process.env.IP_HASH_SALT || process.env.JWT_SECRET || "";
  return createHash("sha256").update(ip + salt).digest("hex").slice(0, 32);
}

const buckets = new Map<string, number[]>();

/** In-memory limiter for one PM2 process: `max` hits per `windowMs`. */
export function limited(key: string, max = 5, windowMs = 10 * 60_000): boolean {
  const now = Date.now();
  const recent = (buckets.get(key) || []).filter((t) => now - t < windowMs);
  recent.push(now);
  buckets.set(key, recent);
  if (buckets.size > 5000) {
    for (const [k, v] of buckets) if (!v.some((t) => now - t < windowMs)) buckets.delete(k);
  }
  return recent.length > max;
}
