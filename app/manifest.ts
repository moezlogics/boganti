import type { MetadataRoute } from "next";
import { getSiteSettings } from "@/lib/queries/site";

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const s = await getSiteSettings();
  return {
    name: `${s.SITE_NAME} — Luxury Car Rental & Desert Safari Dubai`,
    short_name: s.SITE_NAME,
    description: "Luxury car rental, desert safaris, travel packages and VIP airport transfers in Dubai.",
    start_url: "/",
    display: "standalone",
    background_color: s.BRAND_BACKGROUND,
    theme_color: s.BRAND_DARK,
    icons:
      s.SITE_FAVICON && s.SITE_FAVICON !== "/media/favicon.png"
        ? [{ src: s.SITE_FAVICON, sizes: "512x512", purpose: "any" }]
        : [
            { src: "/media/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
            { src: "/media/favicon.png", sizes: "512x512", type: "image/png", purpose: "any" },
          ],
  };
}
