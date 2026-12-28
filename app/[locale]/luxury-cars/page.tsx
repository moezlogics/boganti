import Image from "next/image";
import Link from "next/link";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Check, Star } from "lucide-react";
import type { Locale } from "@/lib/i18n-content";
import { getPageContent, getSiteSettings } from "@/lib/queries/site";
import { getPackages, getTestimonials, getVehicle, getVehicles } from "@/lib/queries/catalog";
import { buildMetadata } from "@/lib/seo";
import { breadcrumbSchema, itemListSchema } from "@/lib/schema";
import { FALLBACK_PHOTO, mediaUrl, photoUrl } from "@/lib/url";
import { money } from "@/lib/utils";
import { formatPhone, telLink } from "@/lib/whatsapp";
import { listingLinks } from "@/lib/listing-contact";
import { SectionHeading } from "@/components/site/SectionHeading";
import { JsonLd } from "@/components/site/JsonLd";
import { CtaBand, FeatureGrid, HeroButtons, Marquee, Stats, bookingHref, Rail } from "@/components/site/blocks";
import { PackageCard, ReviewCard } from "@/components/site/cards";
import { Slideshow } from "@/components/site/media";
import { LuxuryCollection } from "@/components/site/LuxuryCollection";
import { PageFaqs } from "@/components/site/PageFaqs";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  const c = await getPageContent("luxury-cars", locale as Locale);
  return buildMetadata({
    locale: locale as Locale,
    path: "/luxury-cars",
    title: `${c.hero.title} ${c.hero.titleAccent}`,
    description: c.collection.text,
    image: c.hero.slides[0],
  });
}

export default async function LuxuryCarsPage({ params }: Props) {
  const { locale: l } = await params;
  setRequestLocale(l);
  const locale = l as Locale;
  const [c, settings, cars, packages, reviews, nav, t] = await Promise.all([
    getPageContent("luxury-cars", locale),
    getSiteSettings(),
    getVehicles(locale, { category: "luxury-cars" }),
    getPackages(locale, "luxury-packages"),
    getTestimonials(locale, "luxury-cars"),
    getTranslations("nav"),
    getTranslations("common"),
  ]);
  const featured = (await getVehicle(c.hero.featuredVehicleSlug, locale)) ?? cars[0];
  const tel = telLink(settings.PHONE);
  const links = listingLinks(settings);

  return (
    <>
      <JsonLd
        data={[
          breadcrumbSchema([
            { name: nav("home"), path: "/" },
            { name: nav("carRental"), path: "/car-rental" },
            { name: c.hero.title + " " + c.hero.titleAccent, path: "/luxury-cars" },
          ]),
          itemListSchema(cars.map((v) => `/vehicle/${v.slug}`)),
        ]}
      />

      {/* Hero */}
      <section className="relative isolate overflow-hidden bg-primary text-white">
        <Slideshow images={c.hero.slides.map(mediaUrl)} alt={featured?.name ?? ""} className="-z-20" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-black/90 via-black/70 to-black/40 rtl:bg-gradient-to-l" />
        <div className="container grid min-h-[calc(100svh-var(--header-h))] items-center gap-10 py-16 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="animate-fade-up">
            <span className="eyebrow-dark">
              <Star className="h-3.5 w-3.5 fill-gold" /> {c.hero.eyebrow}
            </span>
            <h1 className="mt-6 font-display text-5xl font-bold leading-[0.95] sm:text-6xl lg:text-8xl">
              {c.hero.title}
              <span className="text-gradient-gold block">{c.hero.titleAccent}</span>
            </h1>
            <p className="mt-5 text-lg tracking-wide text-white/70">{c.hero.brandsLine}</p>
            <Stats items={c.hero.stats} className="mt-8 justify-start" />
            <HeroButtons
              className="sm:justify-start"
              primary={{ href: "/booking", label: c.hero.primaryLabel }}
              secondary={tel ? { href: tel, label: `${c.hero.secondaryLabel} ${formatPhone(settings.PHONE)}`, icon: "phone" } : undefined}
            />
          </div>
          {featured && (
            <div className="glass rounded-3xl p-4 md:p-5">
              <div className="relative aspect-[4/3] overflow-hidden rounded-2xl">
                <Image src={photoUrl(c.hero.featuredImages[0] || featured.images[0])} alt={featured.name} fill sizes="(min-width:1024px) 40vw, 100vw" className="object-cover" />
                <span className="absolute start-3 top-3 rounded-full bg-gradient-luxury px-3 py-1 text-xs font-bold text-ink">{c.hero.featuredBadge}</span>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-3">
                {c.hero.featuredImages.slice(1, 3).map((src) => (
                  <div key={src} className="relative aspect-[4/3] overflow-hidden rounded-xl">
                    <Image src={mediaUrl(src)} alt="" fill sizes="20vw" className="object-cover" />
                  </div>
                ))}
              </div>
              <div className="mt-4 flex items-end justify-between gap-3">
                <div>
                  <p className="font-display text-xl font-bold">{featured.name}</p>
                  <p className="text-sm text-white/60">{c.hero.featuredSpecLine}</p>
                  <p className="mt-1 font-display text-2xl font-bold text-gold">
                    AED {money(featured.pricePerDay)}
                    <span className="font-sans text-xs font-normal text-white/50">{t("perDay")}</span>
                  </p>
                </div>
                <Link href={bookingHref("car", featured.slug)} className="btn-gold shrink-0 px-5 py-3">
                  {c.hero.reserveLabel}
                </Link>
              </div>
            </div>
          )}
        </div>
      </section>

      <Marquee items={c.marquee} dark />

      {/* Gallery */}
      <section className="section">
        <div className="container">
          <SectionHeading eyebrow={c.gallery.eyebrow} title={c.gallery.title} text={c.gallery.text} />
          <ul className="grid auto-rows-[180px] grid-cols-2 gap-3 md:auto-rows-[220px] md:grid-cols-4 md:gap-4">
            {c.gallery.items.map((g, i) => (
              <li key={g.image + i} className={`group relative overflow-hidden rounded-2xl ${i === 0 || i === 5 ? "col-span-2 row-span-2" : ""}`}>
                <Image src={mediaUrl(g.image)} alt={`${g.title}, ${g.caption}`} fill sizes={i === 0 || i === 5 ? "(min-width:768px) 50vw, 100vw" : "(min-width:768px) 25vw, 50vw"} className="object-cover transition-transform duration-700 group-hover:scale-110" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent opacity-90" />
                <div className="absolute bottom-3 start-3 end-3 text-white">
                  <p className="font-display text-base font-semibold md:text-lg">{g.title}</p>
                  <p className="text-xs text-gold-light">{g.caption}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Why */}
      <section className="section bg-secondary/60">
        <div className="container">
          <SectionHeading eyebrow={c.why.eyebrow} title={c.why.title} text={c.why.text} />
          <FeatureGrid items={c.why.items} />
        </div>
      </section>

      {/* Collection */}
      <section className="section bg-primary text-white" id="collection">
        <div className="container">
          <SectionHeading eyebrow={c.collection.eyebrow} title={c.collection.title} text={c.collection.text} dark />
          <LuxuryCollection
            selectedLabel={c.collection.selectedLabel}
            cars={cars.map((v) => ({
              slug: v.slug,
              name: v.name,
              typeLabel: v.typeLabel,
              brand: v.brand,
              images: v.images.length ? v.images.map(mediaUrl) : [FALLBACK_PHOTO],
              horsepower: v.horsepower,
              engine: v.engine,
              topSpeed: v.topSpeed,
              acceleration: v.acceleration,
              pricePerDay: v.pricePerDay,
              pricePerHour: v.pricePerHour,
              features: v.features,
              whatsapp: links.vehicle(v),
            }))}
          />
        </div>
      </section>

      {/* Packages */}
      <section className="section">
        <div className="container">
          <SectionHeading eyebrow={c.packages.eyebrow} title={c.packages.title} text={c.packages.text} />
          <div className="mx-auto grid max-w-6xl gap-6 md:grid-cols-3">
            {packages.map((p) => (
              <PackageCard key={p.slug} p={p} bookLabel={c.packages.buttonLabel} showImage={false} whatsapp={links.pkg(p)} />
            ))}
          </div>
        </div>
      </section>

      {/* Reviews */}
      {reviews.length > 0 && (
        <section className="section bg-secondary/60">
          <div className="container">
            <SectionHeading eyebrow={c.reviews.eyebrow} title={c.reviews.title} text={c.reviews.text} />
            <Rail className="md:grid-cols-3 md:gap-6">
              {reviews.map((r) => (
                <ReviewCard key={r.id} r={r} />
              ))}
            </Rail>
          </div>
        </section>
      )}

      <PageFaqs path="/luxury-cars" locale={locale} />
      <CtaBand eyebrow={c.cta.eyebrow} title={c.cta.title} text={c.cta.text} image="/media/lambo-blue-palms.jpg">
        <HeroButtons primary={{ href: bookingHref("car"), label: c.cta.buttonLabel }} secondary={tel ? { href: tel, label: formatPhone(settings.PHONE), icon: "phone" } : undefined} />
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

