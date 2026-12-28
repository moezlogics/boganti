import { getSiteLogo } from "@/lib/image-info";
import { getSiteSettings } from "@/lib/queries/site";
import { thumb } from "@/lib/media-path";
import { cn } from "@/lib/utils";

/** The website's own logo (Site settings → Branding), uncropped. */
export async function AdminLogo({ className }: { className?: string }) {
  const logo = await getSiteLogo(await getSiteSettings());
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={thumb(logo.src, 256)} alt="" width={logo.width} height={logo.height} className={cn("w-auto shrink-0 object-contain", className)} />;
}
