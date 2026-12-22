import { readLocalImage } from "@/lib/image-info";
import { renderShareImage } from "@/lib/share-image";

/**
 * Picture shown when a page is shared (WhatsApp, Facebook, X, …):
 * /share/uploads/2026/12/photo.webp.jpg is /uploads/2026/12/photo.webp as a
 * 1200×630 JPEG, the one size and format every app can show.
 */
export async function GET(_req: Request, ctx: { params: Promise<{ path: string[] }> }) {
  const { path } = await ctx.params;
  const url = `/${path.join("/")}`;
  const file = url.endsWith(".jpg") ? await readLocalImage(url.slice(0, -4)) : null;
  const image = file && (await renderShareImage(file).catch(() => null));
  if (!image) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(image), {
    headers: {
      "Content-Type": "image/jpeg",
      "Content-Length": String(image.length),
      "Cache-Control": "public, max-age=2592000",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
