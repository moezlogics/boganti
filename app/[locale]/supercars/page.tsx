import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Locale } from "@/lib/i18n-content";
import { getPageContent, getSiteSettings } from "@/lib/queries/site";
import { getPackages, getVehicles } from "@/lib/queries/catalog";
import { buildMetadata } from "@/lib/seo";
import { breadcrumbSchema, itemListSchema } from "@/lib/schema";
import { mediaUrl } from "@/lib/url";
import { waLink } from "@/lib/whatsapp";
import { listingLinks } from "@/lib/listing-contact";
import { Rich } from "@/components/site/Rich";
import { Icon } from "@/components/site/Icon";
import { SectionHeading } from "@/components/site/SectionHeading";
import { JsonLd } from "@/components/site/JsonLd";
import { CtaBand, FeatureGrid, HeroButtons, Stats, bookingHref, Rail } from "@/components/site/blocks";
import { PackageCard, VehicleCard } from "@/components/site/cards";
import { PageFaqs } from "@/components/site/PageFaqs";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  const c = await getPageContent("supercars", locale as Locale);
  return buildMetadata({ locale: locale as Locale, path: "/supercars", title: `${c.hero.title} ${c.hero.title2}`, description: c.hero.text, image: c.hero.image });
}

export default async function SupercarsPage({ params }: Props) {
  const { locale: l } = await params;
  setRequestLocale(l);
  const locale = l as Locale;
  const [c, settings, cars, packages, nav] = await Promise.all([
    getPageContent("supercars", locale),
    getSiteSettings(),
    getVehicles(locale, { category: "supercars" }),
    getPackages(locale, "supercar-experiences"),
    getTranslations("nav"),
  ]);
  const wa = waLink(settings.WHATSAPP, settings.WHATSAPP_MESSAGE);
  const links = listingLinks(settings);

  return (
    <>
      <JsonLd
        data={[
          breadcrumbSchema([
            { name: nav("home"), path: "/" },
            { name: nav("carRental"), path: "/car-rental" },
            { name: "Supercars", path: "/supercars" },
          ]),
          itemListSchema(cars.map((v) => `/vehicle/${v.slug}`)),
        ]}
      />

      <section className="relative isolate flex min-h-[calc(100svh-var(--header-h))] items-center overflow-hidden bg-primary text-white">
        <Image src={mediaUrl(c.hero.image)} alt={cars[0]?.name ?? ""} fill priority sizes="100vw" className="-z-20 object-cover" />
        <div className="absolute inset-0 -z-10 bg-gradient-hero" />
        <div className="container py-20 text-center">
          <div className="mx-auto max-w-4xl animate-fade-up">
            <span className="eyebrow-dark">{c.hero.eyebrow}</span>
            <h1 className="mt-6 font-display text-5xl font-bold leading-[1.02] sm:text-6xl lg:text-8xl">
              <Rich text={c.hero.title} accent="text-gradient-gold" />
              <span className="block">
                <Rich text={c.hero.title2} accent="text-gradient-gold" />
              </span>
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-lg text-white/80">{c.hero.text}</p>
            <Stats items={c.hero.stats} className="mt-10" />
            <HeroButtons primary={{ href: "#fleet", label: c.hero.primaryLabel }} />
          </div>
        </div>
      </section>

      <section className="border-b border-border bg-card">
        <ul className="container grid grid-cols-2 divide-border py-6 md:grid-cols-4 md:divide-x rtl:md:divide-x-reverse">
          {c.perks.map((p) => (
            <li key={p.title} className="flex items-center gap-3 px-2 py-3 md:justify-center">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gold/15 text-gold">
                <Icon name={p.icon} className="h-5 w-5" />
              </span>
              <span>
                <span className="block text-sm font-semibold">{p.title}</span>
                <span className="block text-xs text-muted-foreground">{p.text}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section id="fleet" className="section scroll-mt-[var(--header-h)]">
        <div className="container">
          <SectionHeading eyebrow={c.fleet.eyebrow} title={c.fleet.title} text={c.fleet.text} />
          <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-3">
            {cars.map((v, i) => (
              <VehicleCard key={v.slug} v={v} priority={i < 2} whatsapp={links.vehicle(v)} call={links.call} />
            ))}
          </div>
        </div>
      </section>

      <section className="section bg-primary text-white">
        <div className="container">
          <SectionHeading eyebrow={c.packages.eyebrow} title={c.packages.title} text={c.packages.text} dark />
          <Rail className="md:grid-cols-2 md:gap-6 xl:grid-cols-4">
            {packages.map((p) => (
              <PackageCard key={p.slug} p={p} bookLabel={c.packages.buttonLabel} moreLabel={c.packages.moreIncludedLabel} maxIncludes={3} whatsapp={links.pkg(p)} />
            ))}
          </Rail>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <SectionHeading eyebrow={c.gallery.eyebrow} title={c.gallery.title} />
          <ul className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
            {c.gallery.images.map((src, i) => (
              <li key={src + i} className="group relative aspect-square overflow-hidden rounded-2xl">
                <Image src={mediaUrl(src)} alt="" fill sizes="(min-width:768px) 25vw, 50vw" className="object-cover transition-transform duration-700 group-hover:scale-110" />
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section bg-secondary/60">
        <div className="container">
          <SectionHeading title={c.why.title} />
          <FeatureGrid items={c.why.items} />
        </div>
      </section>

      <PageFaqs path="/supercars" locale={locale} />
      <CtaBand title={c.cta.title} text={c.cta.text} image="/media/lambo-rear-side.jpg">
        <HeroButtons primary={{ href: bookingHref("car"), label: c.cta.buttonLabel }} secondary={wa ? { href: wa, label: c.cta.whatsappLabel, icon: "whatsapp" } : undefined} />
      </CtaBand>
    </>
  );
}
