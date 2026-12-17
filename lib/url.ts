/** Public origin without trailing slash, e.g. https://boganti.com */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://boganti.com").replace(/\/+$/, "");

export function absoluteUrl(pathOrUrl: string | null | undefined): string {
  if (!pathOrUrl) return SITE_URL;
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  return `${SITE_URL}${pathOrUrl.startsWith("/") ? "" : "/"}${pathOrUrl}`;
}

/** Path or URL of an image stored in the database. */
export function mediaUrl(src: string | null | undefined): string {
  if (!src) return "";
  if (/^(https?:)?\/\//i.test(src) || src.startsWith("data:")) return src;
  return src.startsWith("/") ? src : `/${src}`;
}
