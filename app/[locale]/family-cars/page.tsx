import Image from "next/image";
import Link from "next/link";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Check, MapPin } from "lucide-react";
import type { Locale } from "@/lib/i18n-content";
import { getPageContent, getSiteSettings } from "@/lib/queries/site";
import { getPackages, getVehicles } from "@/lib/queries/catalog";
import { buildMetadata } from "@/lib/seo";
import { breadcrumbSchema, itemListSchema } from "@/lib/schema";
import { mediaUrl } from "@/lib/url";
import { money, percentOff } from "@/lib/utils";
import { waLink } from "@/lib/whatsapp";
import { listingLinks } from "@/lib/listing-contact";
import { Rich } from "@/components/site/Rich";
import { SectionHeading } from "@/components/site/SectionHeading";
import { JsonLd } from "@/components/site/JsonLd";
import { CtaBand, FeatureGrid, HeroButtons, Marquee, PageHero, Stats, bookingHref, Rail } from "@/components/site/blocks";
import { PackageCard, VehicleCard } from "@/components/site/cards";
import { PageFaqs } from "@/components/site/PageFaqs";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  const c = await getPageContent("family-cars", locale as Locale);
  return buildMetadata({ locale: locale as Locale, path: "/family-cars", title: `${c.hero.title} ${c.hero.titleAccent}`, description: c.hero.text, image: c.hero.image });
}

export default async function FamilyCarsPage({ params }: Props) {
  const { locale: l } = await params;
  setRequestLocale(l);
  const locale = l as Locale;
  const [c, settings, cars, packages, nav] = await Promise.all([
    getPageContent("family-cars", locale),
    getSiteSettings(),
    getVehicles(locale, { category: "family-cars" }),
    getPackages(locale, "family-packages"),
    getTranslations("nav"),
  ]);
  const wa = waLink(settings.WHATSAPP, settings.WHATSAPP_MESSAGE);
  const links = listingLinks(settings);
  const ds = c.desertSafari;
  const safariPkg = packages.find((p) => p.slug === "private-desert-vip-safari");
  const off = percentOff(ds.price, ds.oldPrice);

  return (
    <>
      <JsonLd
        data={[
          breadcrumbSchema([
            { name: nav("home"), path: "/" },
            { name: nav("carRental"), path: "/car-rental" },
            { name: "Family Cars", path: "/family-cars" },
          ]),
          itemListSchema(cars.map((v) => `/vehicle/${v.slug}`)),
        ]}
      />

      <PageHero image={mediaUrl(c.hero.image)} imageAlt={cars[0]?.name} eyebrow={c.hero.eyebrow} title={c.hero.title} titleAccent={c.hero.titleAccent} text={c.hero.text} size="full">
        <Stats items={c.hero.stats} className="mt-10" />
        <HeroButtons primary={{ href: bookingHref("car"), label: c.hero.primaryLabel }} secondary={wa ? { href: wa, label: c.hero.whatsappLabel, icon: "whatsapp" } : undefined} />
      </PageHero>

      <Marquee items={c.marquee} />

      <section className="section">
        <div className="container">
          <SectionHeading eyebrow={c.service.eyebrow} title={c.service.title} text={c.service.text} />
          <FeatureGrid items={c.service.items} columns={3} />
        </div>
      </section>

      <section className="section bg-primary text-white">
        <div className="container">
          <SectionHeading eyebrow={c.fleet.eyebrow} title={c.fleet.title} text={c.fleet.text} dark />
          <div className="grid gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
            {cars.map((v) => (
              <VehicleCard key={v.slug} v={v} dark whatsapp={links.vehicle(v)} call={links.call} />
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="relative isolate overflow-hidden rounded-[2rem] text-white">
            <Image src={mediaUrl(ds.image)} alt={ds.title.replace(/\*/g, "")} fill sizes="100vw" className="-z-20 object-cover" />
            <div className="absolute inset-0 -z-10 bg-gradient-to-r from-black/90 via-black/70 to-black/30 rtl:bg-gradient-to-l" />
            <div className="grid gap-8 p-8 md:p-14 lg:grid-cols-[1.3fr_0.7fr] lg:items-center">
              <div>
                <span className="eyebrow-dark">{ds.eyebrow}</span>
                <h2 className="mt-5 font-display text-4xl font-bold md:text-5xl">
                  <Rich text={ds.title} />
                </h2>
                <p className="mt-4 max-w-xl text-white/80">{ds.text}</p>
                <ul className="mt-6 flex flex-wrap gap-2">
                  {ds.chips.map((chip) => (
                    <li key={chip} className="glass rounded-full px-4 py-2 text-sm">
                      {chip}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="glass rounded-3xl p-6 text-center">
                <p className="text-sm uppercase tracking-[0.2em] text-white/60">{ds.priceLabel}</p>
                <p className="mt-2 text-sm text-white/50 line-through">AED {money(ds.oldPrice)}</p>
                <p className="font-display text-5xl font-bold text-gold">
                  <span className="text-xl">AED </span>
                  {money(ds.price)}
                </p>
                {off && <p className="mt-1 text-sm font-semibold text-gold-light">-{off}%</p>}
                <Link href={bookingHref("package", safariPkg?.slug ?? "private-desert-vip-safari")} className="btn-gold mt-6 w-full py-3.5">
                  {ds.buttonLabel}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section bg-secondary/60">
        <div className="container">
          <SectionHeading eyebrow={c.packages.eyebrow} title={c.packages.title} text={c.packages.text} />
          <Rail className="md:grid-cols-2 md:gap-6">
            {packages.map((p) => (
              <div key={p.slug} className="flex flex-col">
                <PackageCard p={p} bookLabel={c.packages.buttonLabel} moreLabel={c.packages.moreIncludedLabel} maxIncludes={4} className="flex-1" whatsapp={links.pkg(p)} />
                {p.itinerary.length > 0 && (
                  <ol className="-mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-b-3xl border border-t-0 border-border bg-card px-6 pb-5 pt-8 text-xs text-muted-foreground">
                    <MapPin className="h-3.5 w-3.5 text-gold" aria-hidden />
                    {p.itinerary.map((stop, i) => (
                      <li key={stop} className="flex items-center gap-2">
                        {i > 0 && <span className="text-gold" aria-hidden>→</span>}
                        {stop}
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            ))}
          </Rail>
        </div>
      </section>

      <PageFaqs path="/family-cars" locale={locale} />
      <CtaBand eyebrow={c.cta.eyebrow} title={c.cta.title} text={c.cta.text} image="/media/g-wagon-rear-dubai.jpg">
        <HeroButtons primary={{ href: bookingHref("car"), label: c.cta.buttonLabel }} secondary={wa ? { href: wa, label: "WhatsApp", icon: "whatsapp" } : undefined} />
        <ul className="mt-8 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-white/75">
          {c.cta.chips.map((chip) => (
            <li key={chip} className="flex items-center gap-1.5">
              <Check className="h-4 w-4 text-gold" /> {chip}
            </li>
          ))}
        </ul>
      </CtaBand>
    </>
  );
}
