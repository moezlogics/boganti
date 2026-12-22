"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { CalendarCheck, Car, Home, Mountain, Plane } from "lucide-react";
import { cn } from "@/lib/utils";

/** Pages that show their own sticky booking bar at the bottom instead of the tab bar. */
export const OWN_BOTTOM_BAR = (p: string) => p.startsWith("/vehicle/") || p === "/booking";

/** Floating app-style tab bar on phones. */
export function BottomNav() {
  const t = useTranslations("nav");
  const pathname = usePathname();
  if (OWN_BOTTOM_BAR(pathname)) return null;
  const tabs = [
    { href: "/", label: t("home"), icon: Home, match: (p: string) => p === "/" },
    { href: "/car-rental", label: t("carRental"), icon: Car, match: (p: string) => ["/car-rental", "/luxury-cars", "/supercars", "/family-cars", "/large-vehicles", "/compare"].includes(p) },
    { href: "/desert-safari", label: t("tours"), icon: Mountain, match: (p: string) => ["/desert-safari", "/off-road", "/travel-packages"].includes(p) },
    { href: "/airport-transfers", label: t("airportShort"), icon: Plane, match: (p: string) => p === "/airport-transfers" },
  ];
  return (
    <nav
      aria-label={t("quickNav")}
      className="fixed inset-x-3 bottom-[calc(0.6rem+env(safe-area-inset-bottom))] z-40 flex h-16 items-stretch rounded-[26px] bg-ink/95 px-1.5 shadow-float ring-1 ring-white/10 backdrop-blur-xl md:hidden"
    >
      {tabs.map((tab) => {
        const active = tab.match(pathname);
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={active ? "page" : undefined}
            className={cn("flex min-w-0 flex-1 flex-col items-center justify-center gap-1 px-0.5 transition-colors active:scale-95", active ? "text-white" : "text-white/60")}
          >
            <span className={cn("grid h-8 w-12 place-items-center rounded-full transition-colors", active && "bg-gold/20 text-gold")}>
              <tab.icon className="h-[19px] w-[19px]" strokeWidth={active ? 2.4 : 1.9} aria-hidden />
            </span>
            <span className={cn("max-w-full truncate text-[11px] max-[359px]:text-[10px] leading-none", active ? "font-semibold" : "font-medium")}>{tab.label}</span>
          </Link>
        );
      })}
      <Link href="/booking" className="flex min-w-0 flex-1 flex-col items-center justify-center gap-1 px-0.5 text-gold active:scale-95">
        <span className="grid h-8 w-12 place-items-center rounded-full bg-gradient-luxury text-ink shadow-luxury">
          <CalendarCheck className="h-[19px] w-[19px]" strokeWidth={2.2} aria-hidden />
        </span>
        <span className="max-w-full truncate text-[11px] max-[359px]:text-[10px] font-semibold leading-none">{t("bookNow")}</span>
      </Link>
    </nav>
  );
}
