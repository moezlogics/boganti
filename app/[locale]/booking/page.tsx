import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Locale } from "@/lib/i18n-content";
import { getPageContent, getSiteSettings } from "@/lib/queries/site";
import { getPackages, getTransfers, getVehicles } from "@/lib/queries/catalog";
import { buildMetadata } from "@/lib/seo";
import { breadcrumbSchema } from "@/lib/schema";
import { mediaUrl } from "@/lib/url";
import { digitsOnly, formatPhone } from "@/lib/whatsapp";
import { JsonLd } from "@/components/site/JsonLd";
import { PageHero } from "@/components/site/blocks";
import { Icon } from "@/components/site/Icon";
import { BookingForm, type BookingKind } from "@/components/site/BookingForm";
import { PageFaqs } from "@/components/site/PageFaqs";

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  const c = await getPageContent("booking", locale as Locale);
  return buildMetadata({ locale: locale as Locale, path: "/booking", title: c.hero.title, description: c.hero.text, image: c.hero.image });
}

const KINDS: BookingKind[] = ["car", "buggy", "package", "transfer"];

export default async function BookingPage({ params, searchParams }: Props) {
  const { locale: l } = await params;
  setRequestLocale(l);
  const locale = l as Locale;
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
  const typeParam = one(sp.type).toLowerCase();
  const initialKind: BookingKind = KINDS.includes(typeParam as BookingKind) ? (typeParam as BookingKind) : "car";

  const [c, settings, vehicles, packages, transfers, airportsPage, nav] = await Promise.all([
    getPageContent("booking", locale),
    getSiteSettings(),
    getVehicles(locale),
    getPackages(locale),
    getTransfers(locale),
    getPageContent("airport-transfers", locale),
    getTranslations("nav"),
  ]);

  const cars = vehicles.filter((v) => !(v.price30Min || v.price60Min) && v.pricePerDay);
  const buggies = vehicles.filter((v) => v.price30Min || v.price60Min);
  // One entry per package slug, rental plans are not bookable on their own.
  const bookable = packages.filter((p) => !p.placements.every((x) => x === "rental-plans"));
  const wa = digitsOnly(settings.WHATSAPP) || null;
  const phone = digitsOnly(settings.PHONE);

  return (
    <>
      <JsonLd data={breadcrumbSchema([{ name: nav("home"), path: "/" }, { name: nav("bookNow"), path: "/booking" }])} />
      <PageHero image={mediaUrl(c.hero.image)} eyebrow={c.hero.eyebrow} title={c.hero.title} text={c.hero.text} size="sm" />

      <section className="border-b border-border bg-card">
        <ul className="container no-scrollbar flex gap-4 overflow-x-auto py-4 md:grid md:grid-cols-4 md:gap-0 md:py-5">
          {c.trust.map((x) => (
            <li key={x.title} className="flex shrink-0 items-center gap-3 px-1 py-1 md:justify-center md:py-2">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gold/15 text-gold">
                <Icon name={x.icon} className="h-5 w-5" />
              </span>
              <span>
                <span className="block text-sm font-semibold">{x.title}</span>
                <span className="block text-xs text-muted-foreground">{x.text}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="bg-secondary/50 py-6 md:py-16">
        <div className="container">
          <BookingForm
            initialKind={initialKind}
            initialItem={one(sp.item) || null}
            initialRental={one(sp.rental) || null}
            mediaAddon={one(sp.media) === "1"}
            whatsapp={wa}
            phone={phone ? `+${phone}` : null}
            phoneLabel={formatPhone(settings.PHONE)}
            side={c.side}
            terms={c.terms}
            successTitle={c.successTitle}
            successText={c.successText}
            airports={airportsPage.airports.items.map((a) => ({ code: a.code, name: a.name }))}
            options={{
              car: cars.map((v) => ({
                slug: v.slug,
                label: v.name,
                sub: v.typeLabel,
                image: v.images[0] ? mediaUrl(v.images[0]) : null,
                pricePerDay: v.pricePerDay,
                pricePerHour: v.pricePerHour,
              })),
              buggy: buggies.map((v) => ({
                slug: v.slug,
                label: v.name,
                sub: v.tagline,
                image: v.images[0] ? mediaUrl(v.images[0]) : null,
                price30Min: v.price30Min,
                price60Min: v.price60Min,
              })),
              package: bookable.map((p) => ({
                slug: p.slug,
                label: p.title,
                sub: p.duration,
                image: p.image ? mediaUrl(p.image) : null,
                price: p.price,
                priceUnit: p.priceUnit,
              })),
              transfer: transfers.map((tc) => ({
                slug: tc.slug,
                label: tc.name,
                sub: tc.vehicles,
                price: tc.price,
              })),
            }}
          />
        </div>
      </section>
      <PageFaqs path="/booking" locale={locale} />
    </>
  );
}
