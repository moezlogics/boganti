import "server-only";
import { readFile } from "fs/promises";
import { join, normalize, sep } from "path";
import sharp from "sharp";
import { readUpload } from "@/lib/upload";
import type { SiteSettings } from "@/lib/settings";
import { mediaUrl } from "@/lib/url";

const PUBLIC_ROOT = join(/*turbopackIgnore: true*/ process.cwd(), "public");

/** Bytes of an image on this server (/uploads/… or /media/…), or null. */
export async function readLocalImage(src: string): Promise<Buffer | null> {
  if (src.startsWith("/uploads/")) return (await readUpload(src))?.data ?? null;
  if (!src.startsWith("/media/")) return null;
  try {
    const rel = normalize(decodeURIComponent(src.slice(1)));
    if (!rel.startsWith(`media${sep}`)) return null;
    return await readFile(join(/*turbopackIgnore: true*/ PUBLIC_ROOT, rel));
  } catch {
    return null;
  }
}

export type SiteLogo = {
  src: string;
  width: number;
  height: number;
  /** A dark logo with a see-through background: dark areas put white behind it. */
  plate: boolean;
  /** A logo on a white box: in the light header the white blends into the page colour. */
  blend: boolean;
};

type LogoInfo = { ratio: number; plate: boolean; blend: boolean };
const UNKNOWN: LogoInfo = { ratio: 1, plate: false, blend: false };
const known = new Map<string, LogoInfo>();

async function logoInfo(src: string): Promise<LogoInfo> {
  const hit = known.get(src);
  if (hit) return hit;
  const file = await readLocalImage(src);
  if (!file) return UNKNOWN;
  try {
    const { width, height } = await sharp(file).metadata();
    if (!width || !height) return UNKNOWN;
    const { data, info: px } = await sharp(file).resize(96, 96, { fit: "inside" }).toColourspace("srgb").ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    let clear = 0;
    let solid = 0;
    let light = 0;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] < 40) clear++;
      else if (data[i + 3] > 200) {
        solid++;
        light += 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
      }
    }
    const corners = [0, px.width - 1, (px.height - 1) * px.width, px.height * px.width - 1];
    const blend = corners.every((p) => [0, 1, 2, 3].every((c) => data[p * 4 + c] >= 244));
    const info = { ratio: width / height, blend, plate: clear > (data.length / 4) * 0.1 && solid > 0 && light / solid < 90 };
    known.set(src, info);
    return info;
  } catch {
    return UNKNOWN;
  }
}

/** The logo from Site settings with its real proportions, so it is never cropped. */
export async function getSiteLogo(settings: SiteSettings): Promise<SiteLogo> {
  const src = mediaUrl(settings.SITE_LOGO);
  const { ratio, plate, blend } = await logoInfo(src);
  const height = Math.max(settings.logoHeight.mobile, settings.logoHeight.desktop);
  return { src, height, width: Math.max(1, Math.round(height * ratio)), plate, blend };
}
