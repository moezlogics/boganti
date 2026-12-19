import "server-only";
import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";
import { TAGS } from "@/lib/cache";
import { parseSettings, type SiteSettings } from "@/lib/settings";
import { overlay, withDefaults, type Locale } from "@/lib/i18n-content";
import { PAGE_DEFAULTS, type PageKey, type PageContentOf } from "@/lib/content/pages";
import { ADDED_AR } from "@/lib/content/added-ar";

export const getSiteSettings = unstable_cache(
  async (): Promise<SiteSettings> => {
    try {
      const rows = await prisma.setting.findMany();
      return parseSettings(Object.fromEntries(rows.map((r) => [r.key, r.value])));
    } catch {
      return parseSettings({});
    }
  },
  ["site-settings-v1"],
  { tags: [TAGS.settings], revalidate: 3600 },
);

const getStoredContent = unstable_cache(
  async (key: string) => {
    const row = await prisma.pageContent.findUnique({ where: { key } });
    return row ? { data: row.data, dataAr: row.dataAr } : null;
  },
  ["page-content-v1"],
  { tags: [TAGS.content], revalidate: 3600 },
);

/** A page document with stored edits applied, in the visitor's language. */
export async function getPageContent<K extends PageKey>(key: K, locale: Locale): Promise<PageContentOf<K>> {
  const defaults = PAGE_DEFAULTS[key] as PageContentOf<K>;
  let stored: Awaited<ReturnType<typeof getStoredContent>> = null;
  try {
    stored = await getStoredContent(key);
  } catch {
    stored = null;
  }
  const en = withDefaults(defaults, stored?.data);
  return locale === "ar" ? overlay(overlay(en, ADDED_AR[key]), stored?.dataAr) : en;
}

export const getPageMeta = unstable_cache(
  async (path: string) => {
    try {
      return await prisma.pageMeta.findUnique({ where: { path } });
    } catch {
      return null;
    }
  },
  ["page-meta-v1"],
  { tags: [TAGS.meta], revalidate: 3600 },
);
