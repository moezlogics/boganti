import { categoryPath } from "@/lib/category-path";
import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { Cairo, Inter, Playfair_Display } from "next/font/google";
import Script from "next/script";
import { NextIntlClientProvider, hasLocale } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { getPageContent, getSiteSettings } from "@/lib/queries/site";
import { getCategories, getFooterPages } from "@/lib/queries/catalog";
import { logoCss, themeCss } from "@/lib/settings";
import { getSiteLogo } from "@/lib/image-info";
import { mediaUrl, shareImage, SITE_URL } from "@/lib/url";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { telLink, waLink } from "@/lib/whatsapp";
import { ChatWidget } from "@/components/site/ChatWidget";
import { BottomNav } from "@/components/site/BottomNav";
import { JsonLd } from "@/components/site/JsonLd";
import { businessSchema, websiteSchema } from "@/lib/schema";
import { Toaster } from "@/components/ui/sonner";
import type { Locale } from "@/lib/i18n-content";

const playfair = Playfair_Display({ subsets: ["latin"], variable: "--font-display", display: "swap", weight: ["500", "600", "700", "800"], style: ["normal", "italic"] });
const inter = Inter({ subsets: ["latin"], variable: "--font-sans", display: "swap" });
const cairo = Cairo({ subsets: ["arabic", "latin"], variable: "--font-arabic", display: "swap", weight: ["400", "500", "600", "700", "800"] });

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#FFFFFF",
};

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings();
  const icon = mediaUrl(settings.SITE_FAVICON || "/media/favicon.png");
  const other: Record<string, string> = {};
  if (settings.BING_VERIFICATION) other["msvalidate.01"] = settings.BING_VERIFICATION;
  return {
    metadataBase: new URL(SITE_URL),
    applicationName: settings.SITE_NAME,
    icons: { icon: [{ url: icon }], apple: [{ url: icon === "/media/favicon.png" ? "/media/apple-touch-icon.png" : icon }] },
    verification: { google: settings.GSC_VERIFICATION || undefined, other },
    formatDetection: { telephone: false },
    openGraph: { images: [shareImage(settings.DEFAULT_OG_IMAGE, settings.SITE_NAME)] },
  };
}

/** Only the namespaces used by client components are sent to the browser. */
const CLIENT_NAMESPACES = ["nav", "common", "booking", "vehicle", "compare"] as const;

export default async function LocaleLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const loc = locale as Locale;

  const [messages, settings, global, categories, footerPages, t] = await Promise.all([
    getMessages(),
    getSiteSettings(),
    getPageContent("global", loc),
    getCategories(loc, { listedOnly: true }),
    getFooterPages(loc),
    getTranslations("nav"),
  ]);
  const clientMessages = Object.fromEntries(CLIENT_NAMESPACES.map((ns) => [ns, messages[ns]]));
  const carLinks = categories.map((c) => ({ href: categoryPath(c.slug), label: c.name }));
  const css = themeCss(settings) + logoCss(settings);
  const logo = await getSiteLogo(settings);

  return (
    <html lang={locale} dir={locale === "ar" ? "rtl" : "ltr"} className={`${playfair.variable} ${inter.variable} ${cairo.variable}`} suppressHydrationWarning>
      <head>
        <style dangerouslySetInnerHTML={{ __html: css }} />
        <JsonLd data={[businessSchema(settings, loc), websiteSchema(settings, loc)]} />
      </head>
      <body className="min-h-dvh pb-[calc(5.75rem+env(safe-area-inset-bottom))] md:pb-0">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:start-3 focus:top-3 focus:z-[70] focus:rounded-lg focus:bg-ink focus:px-4 focus:py-2 focus:text-white">
          {t("skipToContent")}
        </a>
        <NextIntlClientProvider messages={clientMessages}>
          <SiteHeader
            logo={logo}
            siteName={settings.SITE_NAME}
            badgeValue={global.header.badgeValue}
            badgeLabel={global.header.badgeLabel}
            bookLabel={global.header.bookLabel}
            arabicEnabled={settings.arabicEnabled}
            carLinks={carLinks}
            phoneHref={telLink(settings.PHONE)}
            whatsappHref={waLink(settings.WHATSAPP, settings.WHATSAPP_MESSAGE)}
          />
          <main id="main">{children}</main>
          <SiteFooter
            settings={settings}
            logo={logo}
            description={global.footer.description}
            hoursTitle={global.footer.hoursTitle}
            hoursLabel={global.footer.hoursLabel}
            badgeValue={global.header.badgeValue}
            badgeLabel={global.header.badgeLabel}
            locale={loc}
            carLinks={carLinks}
            footerPages={footerPages.map((p) => ({ slug: p.slug, title: p.title }))}
          />
          <ChatWidget whatsapp={settings.WHATSAPP} logo={logo} {...global.chat} />
          <BottomNav />
          <Toaster containerAriaLabel={locale === "ar" ? "الإشعارات" : "Notifications"} />
        </NextIntlClientProvider>
        {settings.GA_ID && (
          <>
            <Script src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(settings.GA_ID)}`} strategy="afterInteractive" />
            <Script id="ga" strategy="afterInteractive">
              {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config',${JSON.stringify(settings.GA_ID)});`}
            </Script>
          </>
        )}
      </body>
    </html>
  );
}
