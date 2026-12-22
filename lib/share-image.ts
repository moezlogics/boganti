import "server-only";
import sharp from "sharp";
import { SHARE_IMAGE } from "@/lib/url";

/** WhatsApp skips large pictures, so every share image stays well below 300 KB. */
const MAX_BYTES = 280 * 1024;

/**
 * Turns any picture into a 1200×630 JPEG. Wide photos fill the frame; tall or
 * square ones are shown whole on a blurred copy of themselves, so a car or a
 * logo is never cut in half.
 */
export async function renderShareImage(file: Buffer): Promise<Buffer> {
  const { width: W, height: H } = SHARE_IMAGE;
  const flat = await sharp(file).rotate().flatten({ background: "#ffffff" }).resize({ width: 2400, height: 2400, fit: "inside", withoutEnlargement: true }).toBuffer({ resolveWithObject: true });
  const ratio = flat.info.width / flat.info.height;
  const shown = Math.min(ratio / (W / H), W / H / ratio);
  let pixels: Buffer;
  if (shown >= 0.62) {
    pixels = await sharp(flat.data).resize(W, H, { fit: "cover" }).png({ compressionLevel: 1 }).toBuffer();
  } else {
    const whole = await sharp(flat.data).resize(W, H, { fit: "inside" }).toBuffer();
    pixels = await sharp(flat.data).resize(W, H, { fit: "cover" }).blur(28).modulate({ brightness: 0.7 }).composite([{ input: whole }]).png({ compressionLevel: 1 }).toBuffer();
  }
  let out = Buffer.alloc(0);
  for (const quality of [84, 74, 62, 48]) {
    out = Buffer.from(await sharp(pixels).jpeg({ quality, mozjpeg: true }).toBuffer());
    if (out.length <= MAX_BYTES) break;
  }
  return out;
}
