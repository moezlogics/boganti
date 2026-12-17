import "server-only";
import { mkdir, readFile, stat, unlink, writeFile } from "fs/promises";
import { join, normalize, extname, sep } from "path";
import { randomBytes } from "crypto";
import sharp from "sharp";

/**
 * Admin uploads live outside /public, because Next.js only serves files that
 * were in /public at build time. They are served by app/uploads/[...path].
 */
export const UPLOAD_ROOT = process.env.UPLOAD_DIR?.trim() || join(process.cwd(), "storage", "uploads");

const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif"];
const VIDEO_TYPES = ["video/mp4", "video/webm"];
const MAX_IMAGE = 15 * 1024 * 1024;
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

/** Checks the first bytes, because the browser-sent type is only a claim. */
function looksLike(buf: Buffer, type: string) {
  if (buf.length < 12) return false;
  if (type === "image/gif") return buf.subarray(0, 6).toString("latin1") === "GIF87a" || buf.subarray(0, 6).toString("latin1") === "GIF89a";
  if (type === "video/webm") return buf.readUInt32BE(0) === 0x1a45dfa3;
  if (type === "video/mp4") return buf.subarray(4, 8).toString("latin1") === "ftyp";
  return false;
}

export type SavedUpload = { url: string; name: string; mime: string; size: number };

/** Saves an uploaded file. Photos are resized to at most 2400px and stored as WebP. */
export async function saveUpload(file: File): Promise<SavedUpload> {
  const isImage = IMAGE_TYPES.includes(file.type);
  const isVideo = VIDEO_TYPES.includes(file.type);
  if (!isImage && !isVideo) throw new Error("Only JPG, PNG, WebP, AVIF, GIF images or MP4/WebM videos can be uploaded.");
  if (isImage && file.size > MAX_IMAGE) throw new Error("Images can be at most 15 MB.");
  if (isVideo && file.size > MAX_VIDEO) throw new Error("Videos can be at most 80 MB. Compress the video first.");

  const now = new Date();
  const folder = `${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, "0")}`;
  const dir = join(UPLOAD_ROOT, folder);
  await mkdir(dir, { recursive: true });
  const base = `${slugName(file.name)}-${randomBytes(3).toString("hex")}`;
  const input = Buffer.from(await file.arrayBuffer());

  let ext: string;
  let out: Buffer;
  let mime: string;
  if (isImage && file.type !== "image/gif") {
    out = await sharp(input, { failOn: "error" }).rotate().resize({ width: 2400, height: 2400, fit: "inside", withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();
    ext = ".webp";
    mime = "image/webp";
  } else {
    // GIFs and videos are stored as sent. The extension comes from the checked type,
    // never from the file name, so "x.svg" or "x.html" cannot be served as a page.
    if (!looksLike(input, file.type)) throw new Error("This file is not a real GIF, MP4 or WebM file.");
    out = input;
    ext = file.type === "image/gif" ? ".gif" : file.type === "video/webm" ? ".webm" : ".mp4";
    mime = file.type;
  }
  const name = `${base}${ext}`;
  await writeFile(join(dir, name), out);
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
