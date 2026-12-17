import Image from "next/image";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Clock, Mail, MapPin, Phone } from "lucide-react";
import type { SiteSettings } from "@/lib/settings";
import { formatPhone, telLink, waLink } from "@/lib/whatsapp";
import { SocialIcon } from "./SocialIcon";

type Props = {
  settings: SiteSettings;
  description: string;
  hoursTitle: string;
  hoursLabel: string;
  badgeValue: string;
  badgeLabel: string;
  locale: "en" | "ar";
  carLinks: { href: string; label: string }[];
  footerPages: { slug: string; title: string }[];
};

export async function SiteFooter({ settings, description, hoursTitle, hoursLabel, badgeValue, badgeLabel, locale, carLinks, footerPages }: Props) {
  const t = await getTranslations({ locale, namespace: "common" });
  const nav = await getTranslations({ locale, namespace: "nav" });
  const address = locale === "ar" ? settings.ADDRESS_AR || settings.ADDRESS : settings.ADDRESS;
  const quick = [
    { href: "/", label: nav("home") },
    { href: "/car-rental", label: t("ourFleet") },
    { href: "/travel-packages", label: nav("travelPackages") },
    { href: "/airport-transfers", label: nav("airportTransfers") },
    { href: "/desert-safari", label: nav("desertTours") },
    { href: "/off-road", label: nav("safariTours") },
    { href: "/blog", label: nav("blog") },
    { href: "/booking", label: nav("bookNow") },
  ];

  return (
    <footer id="contact" className="relative scroll-mt-[var(--header-h)] overflow-hidden bg-primary text-primary-foreground">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_0%,hsl(var(--gold)/0.10),transparent_55%)]" />
      <div className="container relative grid gap-12 py-16 md:grid-cols-2 md:py-20 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <Image src={settings.SITE_LOGO} alt={nav("logo", { name: settings.SITE_NAME })} width={64} height={64} className="h-16 w-16 rounded-full object-cover ring-1 ring-gold/40" />
          <p className="mt-5 font-display text-3xl font-bold text-gold">{settings.SITE_NAME.toUpperCase()}</p>
          <p className="mt-3 max-w-sm leading-relaxed text-white/65">{description}</p>
          {settings.socialLinks.length > 0 && (
            <div className="mt-6">
              <p className="mb-3 font-display text-lg font-semibold text-gold">{t("followUs")}</p>
              <div className="flex gap-3">
                {settings.socialLinks.map((s) => (
                  <a
                    key={s.network}
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={s.network}
                    className="flex h-11 w-11 items-center justify-center rounded-full border border-gold/25 bg-gold/10 text-gold transition hover:bg-gold hover:text-ink"
                  >
                    <SocialIcon network={s.network} className="h-5 w-5" />
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>

        <nav className="lg:col-span-2" aria-label={t("quickLinks")}>
          <p className="mb-5 font-display text-lg font-semibold text-gold">{t("quickLinks")}</p>
          <ul className="space-y-3">
            {quick.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="text-white/70 transition hover:text-gold">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav className="lg:col-span-2" aria-label={nav("carRental")}>
          <p className="mb-5 font-display text-lg font-semibold text-gold">{nav("carRental")}</p>
          <ul className="space-y-3">
            {carLinks.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="text-white/70 transition hover:text-gold">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="space-y-8 lg:col-span-4">
          <div>
            <p className="mb-5 font-display text-lg font-semibold text-gold">{t("contactTitle")}</p>
            <ul className="space-y-4">
              {settings.PHONE && (
                <li>
                  <a href={telLink(settings.PHONE) ?? "#"} className="group flex items-center gap-3 text-white/75 hover:text-gold" dir="ltr">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gold/15 text-gold">
                      <Phone className="h-4 w-4" />
                    </span>
                    {formatPhone(settings.PHONE)}
                  </a>
                </li>
              )}
              {settings.WHATSAPP && (
                <li>
                  <a href={waLink(settings.WHATSAPP, settings.WHATSAPP_MESSAGE) ?? "#"} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 text-white/75 hover:text-gold">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gold/15 text-gold">
                      <SocialIcon network="WhatsApp" className="h-4 w-4" />
                    </span>
                    {t("whatsappUs")}
                  </a>
                </li>
              )}
              {settings.EMAIL && (
                <li>
                  <a href={`mailto:${settings.EMAIL}`} className="flex items-center gap-3 text-white/75 hover:text-gold">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gold/15 text-gold">
                      <Mail className="h-4 w-4" />
                    </span>
                    <span className="break-all">{settings.EMAIL}</span>
                  </a>
                </li>
              )}
              {address && (
                <li className="flex items-center gap-3 text-white/75">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gold/15 text-gold">
                    <MapPin className="h-4 w-4" />
                  </span>
                  {settings.MAP_URL ? (
                    <a href={settings.MAP_URL} target="_blank" rel="noopener noreferrer" className="hover:text-gold">
                      {address}
                    </a>
                  ) : (
                    <span>{address}</span>
                  )}
                </li>
              )}
            </ul>
          </div>
          <div className="rounded-2xl border border-gold/20 bg-white/5 p-5">
            <p className="flex items-center gap-2 font-display text-lg font-semibold text-gold">
              <Clock className="h-5 w-5" /> {hoursTitle}
            </p>
            <div className="mt-2 flex items-baseline justify-between gap-3">
              <span className="text-white/70">{hoursLabel}</span>
              <span className="font-display text-2xl font-bold text-white">{settings.open247 ? t("open247") : settings.OPENING_HOURS}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="relative border-t border-white/10">
        <div className="container flex flex-col items-center justify-between gap-4 py-6 text-sm text-white/50 md:flex-row">
          <p>
            © {new Date().getFullYear()} {settings.LEGAL_NAME}. {t("rights")}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
            {footerPages.map((p) => (
              <Link key={p.slug} href={`/${p.slug}`} className="hover:text-gold">
                {p.title}
              </Link>
            ))}
            <span className="flex items-baseline gap-1.5">
              <span className="font-display text-lg font-bold text-gold">{badgeValue}</span>
              <span>{badgeLabel}</span>
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
