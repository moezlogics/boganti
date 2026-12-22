import "server-only";
import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";
import { TAGS } from "@/lib/cache";
import { parseSettings, type SiteSettings } from "@/lib/settings";
import { overlay, withDefaults, type Locale } from "@/lib/i18n-content";
import { PAGE_DEFAULTS, type PageKey, type PageContentOf } from "@/lib/content/pages";
import { ADDED_AR } from "@/lib/content/added-ar";

// Database errors are not caught here: lib/prisma.ts retries short hiccups, and an
// error that remains keeps the last good page online instead of caching defaults.
export const getSiteSettings = unstable_cache(
  async (): Promise<SiteSettings> => {
    const rows = await prisma.setting.findMany();
    return parseSettings(Object.fromEntries(rows.map((r) => [r.key, r.value])));
  },
  ["site-settings-v3"],
  { tags: [TAGS.settings], revalidate: 3600 },
);

const getStoredContent = unstable_cache(
  async (key: string) => {
    const row = await prisma.pageContent.findUnique({ where: { key } });
    return row ? { data: row.data, dataAr: row.dataAr } : null;
  },
  ["page-content-v2"],
  { tags: [TAGS.content], revalidate: 3600 },
);

/** A page document with stored edits applied, in the visitor's language. */
export async function getPageContent<K extends PageKey>(key: K, locale: Locale): Promise<PageContentOf<K>> {
  const defaults = PAGE_DEFAULTS[key] as PageContentOf<K>;
  const stored = await getStoredContent(key);
  const en = withDefaults(defaults, stored?.data);
  return locale === "ar" ? overlay(overlay(en, ADDED_AR[key]), stored?.dataAr) : en;
}

export const getPageMeta = unstable_cache(
  async (path: string) => prisma.pageMeta.findUnique({ where: { path } }),
  ["page-meta-v2"],
  { tags: [TAGS.meta], revalidate: 3600 },
);
