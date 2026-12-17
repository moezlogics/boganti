import { defineRouting } from "next-intl/routing";
import { createNavigation } from "next-intl/navigation";

/**
 * One URL per page; the language is a visitor setting, not part of the URL.
 * proxy.ts reads the NEXT_LOCALE cookie and rewrites to /en/... or /ar/...
 * internally. English is the default and the only version crawlers see.
 */
export const routing = defineRouting({
  locales: ["en", "ar"],
  defaultLocale: "en",
  localePrefix: "never",
  localeDetection: false,
  localeCookie: false,
  alternateLinks: false,
});

export const { Link, redirect, usePathname, useRouter } = createNavigation(routing);
