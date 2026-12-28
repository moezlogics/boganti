import "server-only";
import { mkdir, readFile, stat, unlink, writeFile } from "fs/promises";
import { join, normalize, extname, sep } from "path";
import { randomBytes } from "crypto";
import sharp from "sharp";
import { FormError } from "@/lib/admin/form-error";

/**
 * Admin uploads live outside /public, because Next.js only serves files that
 * were in /public at build time. They are served by app/uploads/[...path].
 */
export const UPLOAD_ROOT = process.env.UPLOAD_DIR?.trim() || join(process.cwd(), "storage", "uploads");

const MAX_IMAGE = 30 * 1024 * 1024;
const MAX_VIDEO = 80 * 1024 * 1024;

export const MIME_BY_EXT: Record<string, string> = {
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".gif": "image/gif",
  ".avif": "image/avif",
  ".svg": "image/svg+xml",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
};

function slugName(name: string) {
  return (
    name
      .replace(/\.[^.]+$/, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 50) || "file"
  );
}

type Kind = "photo" | "gif" | "mp4" | "webm" | "heic" | "mov" | null;

/** What the file really is, from its first bytes. The name and the type sent by the browser are only claims (and often missing). */
function kindOf(buf: Buffer): Kind {
  if (buf.length < 12) return null;
  const text = (from: number, to: number) => buf.subarray(from, to).toString("latin1");
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "photo"; // JPG
  if (buf.readUInt32BE(0) === 0x89504e47) return "photo"; // PNG
  if (text(0, 4) === "RIFF" && text(8, 12) === "WEBP") return "photo";
  if (text(0, 6) === "GIF87a" || text(0, 6) === "GIF89a") return "gif";
  if (buf.readUInt32BE(0) === 0x1a45dfa3) return "webm";
  if (text(4, 8) === "ftyp") {
    const brand = text(8, 12);
    if (/^avi[fs]$/.test(brand)) return "photo";
    if (/^(hei[cxms]|hev[cxms]|mif1|msf1)$/.test(brand)) return "heic";
    return brand.startsWith("qt") ? "mov" : "mp4";
  }
  return null;
}

export type SavedUpload = { url: string; name: string; mime: string; size: number };

/** Saves an uploaded file. Photos are resized to at most 2400px and stored as WebP. */
export async function saveUpload(file: File): Promise<SavedUpload> {
  if (!file.size) throw new FormError("This file is empty. Choose it again.");
  if (file.size > MAX_VIDEO) throw new FormError("Videos can be at most 80 MB. Compress the video first.");
  const input = Buffer.from(await file.arrayBuffer());
  const kind = kindOf(input);
  if (kind === "heic") throw new FormError("This is an iPhone HEIC photo, which websites cannot show. Save it as JPG first, or upload it straight from the iPhone.");
  if (kind === "mov") throw new FormError("This is an iPhone MOV video. Convert it to MP4 first.");
  if (!kind) throw new FormError("Only JPG, PNG, WebP, AVIF or GIF photos and MP4 or WebM videos can be uploaded.");
  if ((kind === "photo" || kind === "gif") && file.size > MAX_IMAGE) throw new FormError("Photos can be at most 30 MB.");

  let ext: string;
  let out: Buffer;
  let mime: string;
  if (kind === "photo") {
    try {
      out = await sharp(input, { failOn: "error" }).rotate().resize({ width: 2400, height: 2400, fit: "inside", withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();
    } catch {
      throw new FormError("This photo is damaged or was only partly downloaded. Open it on your device to check, then upload it again.");
    }
    ext = ".webp";
    mime = "image/webp";
  } else {
    // GIFs and videos are stored as sent. The extension comes from the checked content,
    // never from the file name, so "x.svg" or "x.html" cannot be served as a page.
    out = input;
    ext = `.${kind}`;
    mime = kind === "gif" ? "image/gif" : `video/${kind}`;
  }

  const now = new Date();
  const folder = `${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, "0")}`;
  const dir = join(UPLOAD_ROOT, folder);
  const name = `${slugName(file.name)}-${randomBytes(3).toString("hex")}${ext}`;
  try {
    await mkdir(dir, { recursive: true });
    await writeFile(join(dir, name), out);
  } catch (e) {
    console.error("[upload] cannot write to", dir, e);
    const full = (e as NodeJS.ErrnoException).code === "ENOSPC";
    throw new FormError(full ? "The server disk is full, so the file could not be saved." : "The server is not allowed to save files in its uploads folder. Ask your developer to check the folder's permissions.", undefined, 500);
  }
  return { url: `/uploads/${folder}/${name}`, name: file.name.slice(0, 120), mime, size: out.length };
}

/** Absolute path for a /uploads/... URL, or null when it points outside the upload folder. */
export function uploadPath(url: string): string | null {
  if (!url.startsWith("/uploads/")) return null;
  const rel = normalize(decodeURIComponent(url.slice("/uploads/".length)));
  if (rel.startsWith("..") || rel.includes(`..${sep}`)) return null;
  // Uploads are runtime files outside the build, so the bundler must not trace this path.
  const full = join(/*turbopackIgnore: true*/ UPLOAD_ROOT, rel);
  return full.startsWith(UPLOAD_ROOT) ? full : null;
}

export async function deleteUpload(url: string) {
  const p = uploadPath(url);
  if (p) await unlink(p).catch(() => undefined);
}

export async function readUpload(url: string) {
  const p = uploadPath(url);
  if (!p) return null;
  try {
    const info = await stat(/*turbopackIgnore: true*/ p);
    if (!info.isFile()) return null;
    return { data: await readFile(/*turbopackIgnore: true*/ p), size: info.size, mtime: info.mtime, mime: MIME_BY_EXT[extname(p).toLowerCase()] || "application/octet-stream" };
  } catch {
    return null;
  }
}
