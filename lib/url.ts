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

/** Shown for a car, category or article that has no photo yet. */
export const FALLBACK_PHOTO = "/media/dubai-luxury-car.jpg";
export const photoUrl = (src: string | null | undefined) => mediaUrl(src) || FALLBACK_PHOTO;

/** Size of the pictures made by app/share for link previews. */
export const SHARE_IMAGE = { width: 1200, height: 630 } as const;

/**
 * Open Graph image for a picture. Pictures on this server go through /share,
 * which returns a 1200×630 JPEG; a link to another website is used as it is.
 */
export function shareImage(src: string | null | undefined, alt: string) {
  const path = mediaUrl(src);
  if (!/^\/(media|uploads)\/.+\.(jpe?g|png|webp|avif|gif)$/i.test(path)) return { url: absoluteUrl(path), alt };
  return { url: absoluteUrl(`/share${path}.jpg`), ...SHARE_IMAGE, type: "image/jpeg", alt };
}
