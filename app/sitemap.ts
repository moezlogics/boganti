import type { MetadataRoute } from "next";
import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";
import { TAGS } from "@/lib/cache";
import { absoluteUrl } from "@/lib/url";

export const revalidate = 3600;

const STATIC: { path: string; priority: number; freq: MetadataRoute.Sitemap[number]["changeFrequency"] }[] = [
  { path: "/", priority: 1, freq: "weekly" },
  { path: "/car-rental", priority: 0.9, freq: "weekly" },
  { path: "/luxury-cars", priority: 0.9, freq: "weekly" },
  { path: "/supercars", priority: 0.9, freq: "weekly" },
  { path: "/family-cars", priority: 0.8, freq: "weekly" },
  { path: "/large-vehicles", priority: 0.6, freq: "monthly" },
  { path: "/travel-packages", priority: 0.9, freq: "weekly" },
  { path: "/desert-safari", priority: 0.9, freq: "weekly" },
  { path: "/off-road", priority: 0.8, freq: "weekly" },
  { path: "/airport-transfers", priority: 0.8, freq: "monthly" },
  { path: "/booking", priority: 0.7, freq: "monthly" },
  { path: "/blog", priority: 0.7, freq: "weekly" },
  { path: "/compare", priority: 0.4, freq: "monthly" },
];

/** One URL per page: English and Arabic share the address (language is a cookie). */
/**
 * Tagged like the page queries, so any admin save that touches vehicles, articles,
 * pages, page titles (noindex) or page texts refreshes the sitemap at once.
 * Articles scheduled for later appear within the hour (the revalidate below).
 */
const sitemapData = unstable_cache(
  () =>
    Promise.all([
      prisma.vehicle.findMany({ where: { isPublished: true }, select: { slug: true, updatedAt: true } }),
      prisma.blogPost.findMany({ where: { isPublished: true, publishedAt: { lte: new Date() } }, select: { slug: true, updatedAt: true } }),
      prisma.page.findMany({ where: { isPublished: true }, select: { slug: true, updatedAt: true } }),
      prisma.pageMeta.findMany({ where: { noindex: true }, select: { path: true } }),
      prisma.pageContent.findMany({ select: { updatedAt: true } }),
    ]),
  ["sitemap-v2"],
  { tags: [TAGS.vehicles, TAGS.blog, TAGS.pages, TAGS.meta, TAGS.content], revalidate: 3600 },
);

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // No empty fallback: on a database error the last good sitemap stays online.
  const [vehicles, posts, pages, hidden, content] = await sitemapData();
  const noindex = new Set(hidden.map((h) => h.path));
  const contentDate = content.reduce<Date | undefined>((a, c) => (!a || c.updatedAt > a ? c.updatedAt : a), undefined);

  const entries: MetadataRoute.Sitemap = [
    ...STATIC.map((s) => ({ url: absoluteUrl(s.path), lastModified: contentDate, changeFrequency: s.freq, priority: s.priority })),
    ...vehicles.map((v) => ({ url: absoluteUrl(`/vehicle/${v.slug}`), lastModified: v.updatedAt, changeFrequency: "monthly" as const, priority: 0.7 })),
    ...posts.map((p) => ({ url: absoluteUrl(`/blog/${p.slug}`), lastModified: p.updatedAt, changeFrequency: "monthly" as const, priority: 0.6 })),
    ...pages.map((p) => ({ url: absoluteUrl(`/${p.slug}`), lastModified: p.updatedAt, changeFrequency: "yearly" as const, priority: 0.3 })),
  ];
  return entries.filter((e) => !noindex.has(new URL(e.url).pathname));
}
