import { SITE_URL } from "@/lib/url";

/** Photo types the browser may offer. HEIC is left out on purpose: iPhones then hand over a JPG by themselves. */
export const IMAGE_ACCEPT = "image/jpeg,image/png,image/webp,image/avif,image/gif";
export const VIDEO_ACCEPT = "video/mp4,video/webm";

function ownHost(host: string) {
  const site = new URL(SITE_URL).hostname.replace(/^www\./, "");
  const here = typeof window === "undefined" ? "" : window.location.hostname;
  return host.replace(/^www\./, "") === site || host === here;
}

/**
 * Turns what people paste into a photo box into the path stored in the database:
 * a full link to this website, or the address of a resized copy, becomes /uploads/… or /media/….
 */
export function cleanMediaPath(raw: string): string {
  let v = raw.trim();
  if (/^https?:\/\//i.test(v)) {
    try {
      const u = new URL(v);
      if (!ownHost(u.hostname)) return v;
      v = u.pathname + u.search;
    } catch {
      return v;
    }
  }
  const resized = /^\/_next\/image\?(?:.*&)?url=([^&]+)/.exec(v);
  if (resized) {
    try {
      v = decodeURIComponent(resized[1]);
    } catch {}
  }
  const share = /^\/share(\/(?:media|uploads)\/.+)\.jpg$/i.exec(v);
  if (share) v = share[1];
  if (/^(media|uploads|videos)\//.test(v)) v = `/${v}`;
  return v.startsWith("/") ? v.split(/[?#]/)[0] : v;
}

/** The same for every photo address inside a page document; texts and links stay as they are. */
export function cleanMediaDeep<T>(value: T): T {
  if (typeof value === "string") return (/^\s*(https?:\/\/[^\s/]+)?\/?(_next\/image\?|(uploads|media|videos)\/)\S*\s*$/i.test(value) ? cleanMediaPath(value) : value) as T;
  if (Array.isArray(value)) return value.map(cleanMediaDeep) as T;
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, cleanMediaDeep(v)])) as T;
  return value;
}

/** A file on this website. Photos from other websites do not show, so forms refuse them. */
export function isSitePath(v: string) {
  return /^\/(?!\/)[^\s"'<>\\]+$/.test(v);
}

/** Small copy of a photo for admin lists, so a page of thumbnails stays light. */
export function thumb(src: string, width: 128 | 256 | 384 = 384) {
  return /^\/(uploads|media)\/.+\.(jpe?g|png|webp|avif)$/i.test(src) ? `/_next/image?url=${encodeURIComponent(src)}&w=${width}&q=75` : src;
}
