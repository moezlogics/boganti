import Image from "next/image";
import type { SiteLogo } from "@/lib/image-info";
import { cn } from "@/lib/utils";

/**
 * The logo exactly as uploaded: no crop, no rounding. Its height comes from
 * Site settings (--logo-h, one size for phones and one for computers).
 */
export function Logo({ logo, alt, priority, onDark, className }: { logo: SiteLogo; alt: string; priority?: boolean; onDark?: boolean; className?: string }) {
  return (
    <Image
      src={logo.src}
      alt={alt}
      width={logo.width}
      height={logo.height}
      priority={priority}
      unoptimized={/^https?:/i.test(logo.src)}
      className={cn("h-[var(--logo-h)] w-auto max-w-full object-contain object-left rtl:object-right", onDark ? logo.plate && "bg-white p-1.5" : logo.blend && "mix-blend-multiply", className)}
    />
  );
}
