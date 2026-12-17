import "server-only";
import { revalidateTag } from "next/cache";

/**
 * Cache tags used by the public site. Every query in lib/queries is tagged,
 * and every admin write calls `invalidate()` with the tags it touched.
 */
export const TAGS = {
  settings: "settings",
  content: "page-content",
  meta: "page-meta",
  vehicles: "vehicles",
  categories: "categories",
  packages: "packages",
  transfers: "transfers",
  testimonials: "testimonials",
  blog: "blog",
  pages: "pages",
  faqs: "faqs",
  redirects: "redirects",
} as const;

export type CacheTag = (typeof TAGS)[keyof typeof TAGS];

/** Expire tags so the very next request renders fresh data. */
export function invalidate(...tags: CacheTag[]) {
  for (const tag of new Set(tags)) revalidateTag(tag, { expire: 0 });
}
