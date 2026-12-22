import "server-only";
import type { Metadata } from "next";
import { getPageMeta, getSiteSettings } from "@/lib/queries/site";
import { absoluteUrl, shareImage } from "@/lib/url";
import { tr, type Locale } from "@/lib/i18n-content";

export type SeoInput = {
  locale: Locale;
  /** Path of the page, e.g. "/luxury-cars". Also the canonical URL. */
  path: string;
  title: string;
  description?: string | null;
  keywords?: string | null;
  image?: string | null;
  noindex?: boolean;
  type?: "website" | "article";
  publishedTime?: string;
  modifiedTime?: string;
};

const MAX_TITLE = 62;

export function plainText(html: string | null | undefined, max = 160): string {
  if (!html) return "";
  const text = html
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\*/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  const space = cut.lastIndexOf(" ");
  return (space > 80 ? cut.slice(0, space) : cut).replace(/[,.;:\s]+$/, "") + "…";
}

/**
 * Metadata for a public page. Admin → Page titles can override the title,
 * description, keywords, share image and indexing of any path.
 */
export async function buildMetadata(input: SeoInput): Promise<Metadata> {
  const [settings, override] = await Promise.all([getSiteSettings(), getPageMeta(input.path)]);
  const canonical = absoluteUrl(input.path || "/");

  const rawTitle = ((override && tr(override, "title", input.locale)) || input.title).replace(/\*/g, "").trim();
  const suffix = settings.TITLE_SUFFIX || settings.SITE_NAME;
  const title =
    rawTitle.toLowerCase().includes(settings.SITE_NAME.toLowerCase()) || rawTitle.length + suffix.length + 3 > MAX_TITLE
      ? rawTitle
      : `${rawTitle} | ${suffix}`;

  const description = plainText((override && tr(override, "description", input.locale)) || input.description, 160) || undefined;
  const keywords = (override && tr(override, "keywords", input.locale)) || input.keywords || undefined;
  const image = shareImage(override?.ogImage || input.image || settings.DEFAULT_OG_IMAGE, title);
  const noindex = !!(override?.noindex || input.noindex);

  return {
    title: { absolute: title },
    description,
    keywords: keywords || undefined,
    alternates: { canonical },
    robots: noindex
      ? { index: false, follow: true }
      : { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 },
    openGraph: {
      type: input.type || "website",
      url: canonical,
      siteName: settings.SITE_NAME,
      title,
      description,
      locale: input.locale === "ar" ? "ar_AE" : "en_AE",
      images: [image],
      ...(input.type === "article" ? { publishedTime: input.publishedTime, modifiedTime: input.modifiedTime } : {}),
    },
    twitter: { card: "summary_large_image", title, description, images: [{ url: image.url, alt: image.alt }] },
  };
}
