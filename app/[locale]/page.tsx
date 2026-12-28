import { categoryPath } from "@/lib/category-path";
import Image from "next/image";
import Link from "next/link";
import { setRequestLocale } from "next-intl/server";
import { ArrowRight, ChevronDown, Phone, Sparkles, Star } from "lucide-react";
import type { Locale } from "@/lib/i18n-content";
import { getPageContent, getSiteSettings } from "@/lib/queries/site";
import { getCategories, getPackages, getPosts, getTransfers, getVehicles } from "@/lib/queries/catalog";
import { buildMetadata } from "@/lib/seo";
import { itemListSchema } from "@/lib/schema";
import { FALLBACK_PHOTO, mediaUrl } from "@/lib/url";
import { money } from "@/lib/utils";
import { formatPhone, telLink, waLink } from "@/lib/whatsapp";
import { listingLinks } from "@/lib/listing-contact";
import { Rich } from "@/components/site/Rich";
import { SectionHeading } from "@/components/site/SectionHeading";
import { Icon } from "@/components/site/Icon";
import { SocialIcon } from "@/components/site/SocialIcon";
import { JsonLd } from "@/components/site/JsonLd";
import { FeatureGrid, HeroPhoto, Stats, bookingHref, Rail } from "@/components/site/blocks";
import { SETTING_DEFAULTS } from "@/lib/settings";
import { PackageCard, PostCard, TransferCard, VehicleCard } from "@/components/site/cards";
import { Slideshow } from "@/components/site/media";
import { Newsletter } from "@/components/site/Newsletter";
import { PageFaqs } from "@/components/site/PageFaqs";
import { ListingTabs } from "@/components/site/ListingTabs";
import { getTranslations } from "next-intl/server";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  const [c, settings] = await Promise.all([getPageContent("home", locale as Locale), getSiteSettings()]);
  // A share image chosen in Site settings wins; until then the hero photo is used.
  const image = settings.DEFAULT_OG_IMAGE === SETTING_DEFAULTS.DEFAULT_OG_IMAGE ? c.hero.image : settings.DEFAULT_OG_IMAGE;
  return buildMetadata({ locale: locale as Locale, path: "/", title: "Boganti | Luxury Car Rental & Desert Safari in Dubai", description: c.hero.text, image });
}

export default async function HomePage({ params }: Props) {
  const { locale: l } = await params;
  setRequestLocale(l);
  const locale = l as Locale;
  const [c, settings, categories, packages, tours, transfers, fleet, posts, t, tc, vehicles] = await Promise.all([
    getPageContent("home", locale),
    getSiteSettings(),
    getCategories(locale, { listedOnly: true }),
    getPackages(locale, "home-packages"),
    getPackages(locale, "home-offroad"),
    getTransfers(locale),
    getVehicles(locale, { home: true }),
    getPosts(locale, 3),
    getTranslations("common"),
    getPageContent("airport-transfers", locale),
    getVehicles(locale),
  ]);
  const heroVehicles = vehicles;
  const wa = waLink(settings.WHATSAPP, settings.WHATSAPP_MESSAGE);
  const tel = telLink(settings.PHONE);
  const links = listingLinks(settings);
  // Cars for the list under the hero: every published car in a car category
  // (desert buggies and off-road vehicles have their own section further down).
  const carCategories = categories.map((cat) => cat.slug);
  const cars = vehicles.filter((v) => !(v.price30Min || v.price60Min) && v.categories.some((cat) => carCategories.includes(cat.slug)));

  return (
    <>
      <JsonLd data={itemListSchema(cars.map((v) => `/vehicle/${v.slug}`), c.cars.title.replace(/\*/g, ""))} />

      {/* ------------------------------------------------------------ Hero */}
      <section id="home" className="relative isolate flex min-h-[calc(100svh-var(--header-h))] items-center overflow-hidden bg-primary text-white">
        <HeroPhoto src={mediaUrl(c.hero.image)} />
        <div className="absolute inset-0 -z-10 bg-gradient-hero" />
        <div className="container py-16 text-center md:py-20">
          <div className="mx-auto max-w-4xl animate-fade-up">
            <span className="eyebrow-dark">
              <span className="flex gap-0.5" aria-hidden>
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} className="h-3 w-3 fill-gold text-gold" />
                ))}
              </span>
              {c.hero.eyebrow}
            </span>
            <h1 className="mt-6">
              <span className="text-gradient-gold block font-display text-6xl font-bold tracking-tight sm:text-7xl md:text-8xl lg:text-9xl">{c.hero.title}</span>
              <span className="mt-4 flex items-center justify-center gap-4 font-display text-xl italic text-gold-light md:text-3xl">
                <span className="h-px w-10 bg-gold/60 md:w-16" aria-hidden />
                {c.hero.tagline}
                <span className="h-px w-10 bg-gold/60 md:w-16" aria-hidden />
              </span>
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-white/80 md:text-xl">
              <Rich text={c.hero.text} accent="text-gold font-semibold" />
            </p>
            <ul className="mt-8 flex flex-wrap justify-center gap-3">
              {c.hero.chips.map((chip) => (
                <li key={chip.label} className="glass flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium">
                  <Icon name={chip.icon} className="h-4 w-4 text-gold" />
                  {chip.label}
                </li>
              ))}
            </ul>
            <div className="mt-10 flex flex-col justify-center gap-3 sm:flex-row sm:gap-4">
              <Link href="/booking" className="btn-gold group px-10 py-4 text-base">
                {c.hero.primaryLabel}
                <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1 rtl:rotate-180" />
              </Link>
              <a href="#cars" className="btn-outline-gold px-10 py-4 text-base text-gold-light hover:text-white">
                {c.hero.secondaryLabel}
              </a>
            </div>
            <div className="mt-12">
              <p className="mb-4 text-xs uppercase tracking-[0.25em] text-white/50">{c.hero.trustedLabel}</p>
              <Stats items={c.hero.stats} />
            </div>
          </div>
        </div>
        <a href="#cars" className="absolute bottom-6 start-1/2 hidden -translate-x-1/2 flex-col items-center gap-1 text-xs uppercase tracking-[0.2em] text-white/60 hover:text-gold md:flex rtl:translate-x-1/2">
          {t("scroll")}
          <ChevronDown className="h-5 w-5 animate-bounce" />
        </a>
      </section>

      {/* ------------------------------------------------------------ Cars for rent */}
      {cars.length > 0 && (
        <section id="cars" className="section scroll-mt-[var(--header-h)]">
          <div className="container">
            <SectionHeading eyebrow={c.cars.eyebrow} title={c.cars.title} text={c.cars.text} />
            <ListingTabs
              label={c.cars.title.replace(/\*/g, "")}
              allLabel={c.cars.allLabel}
              showMoreLabel={c.cars.showMoreLabel}
              tabs={categories.map((cat) => ({ id: cat.slug, label: cat.name }))}
              items={cars.map((v, i) => ({
                key: v.slug,
                cats: v.categories.map((cat) => cat.slug),
                price: v.pricePerDay,
                node: <VehicleCard v={v} whatsapp={links.vehicle(v)} call={links.call} priority={i < 2} />,
              }))}
            />
            <div className="mt-10 flex flex-col justify-center gap-3 sm:flex-row">
              <Link href="/car-rental#all-cars" className="btn-gold px-8 py-3.5">
                {c.cars.viewAllLabel} <ArrowRight className="h-4 w-4 rtl:rotate-180" />
              </Link>
              <Link href="/compare" className="btn-outline-gold px-8 py-3.5">
                {c.cars.compareLabel}
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* ------------------------------------------------------------ Categories */}
      <section id="car-rental" className="section scroll-mt-[var(--header-h)] bg-primary text-white">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_80%_0%,hsl(var(--gold)/0.12),transparent_50%)]" />
        <div className="container relative">
          <SectionHeading eyebrow={c.categories.eyebrow} title={c.categories.title} text={c.categories.text} dark />
          <div className="grid gap-5 md:grid-cols-2 md:gap-6 lg:grid-cols-3">
            {categories.map((cat, i) => {
              const hero = cat.heroVehicleSlug ? heroVehicles.find((v) => v.slug === cat.heroVehicleSlug) : null;
              // The first photos are enough for the slideshow; a car can have dozens.
              const images = [cat.image, ...(hero?.images ?? [])].filter(Boolean).slice(0, 6).map((s) => mediaUrl(s!));
              if (!images.length) images.push(FALLBACK_PHOTO);
              const from = hero?.pricePerDay ?? cat.fromPrice;
              const big = i === 0;
              return (
                <article key={cat.slug} className={`group relative isolate overflow-hidden rounded-3xl border border-white/10 ${big ? "min-h-[460px] md:col-span-2 md:min-h-[520px] lg:col-span-3" : "min-h-[380px] md:last:even:col-span-2 lg:last:even:col-span-1"}`}>
                  {big && images.length > 1 ? (
                    <Slideshow images={[...new Set(images)]} alt={cat.name} interval={4000} dots priority={false} sizes="(min-width:768px) 90vw, 100vw" className="-z-20" />
                  ) : (
                    <Image src={images[0]} alt={cat.name} fill sizes="(min-width:768px) 45vw, 100vw" className="-z-20 object-cover transition-transform duration-700 group-hover:scale-105" />
                  )}
                  <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/95 via-black/50 to-black/10" />
                  <div className="flex h-full flex-col justify-end p-6 md:p-8">
                    <div className="mb-auto flex items-start justify-between gap-3">
                      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gold/20 text-gold backdrop-blur-sm">
                        <Icon name={cat.slug === "family-cars" ? "users" : cat.slug === "large-vehicles" ? "truck" : cat.slug === "supercars" ? "zap" : "car"} className="h-6 w-6" />
                      </span>
                      {cat.featured && (
                        <span className="flex items-center gap-1 rounded-full bg-gradient-luxury px-3 py-1 text-xs font-bold text-ink">
                          <Sparkles className="h-3.5 w-3.5" /> {t("featured")}
                        </span>
                      )}
                    </div>
                    <h3 className={`mt-24 font-display font-bold ${big ? "text-4xl md:text-5xl" : "text-3xl"}`}>{cat.name}</h3>
                    {hero && big && <p className="mt-1 text-gold-light">{hero.name}</p>}
                    <p className="mt-3 max-w-xl text-white/75">{cat.homeDescription}</p>
                    {cat.brands.length > 0 && (
                      <ul className="mt-4 flex flex-wrap gap-2">
                        {cat.brands.map((b) => (
                          <li key={b} className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs backdrop-blur-sm">
                            {b}
                          </li>
                        ))}
                      </ul>
                    )}
                    <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5">
                      <p className="text-sm text-white/70">
                        <span className="font-semibold text-white">
                          {cat.vehicleCount} {t("vehicles")}
                        </span>
                        <span className="mx-2 text-white/30">|</span>
                        {t("from")} <span className="font-display text-lg font-bold text-gold">AED {money(from)}</span>
                        {t("perDay")}
                      </p>
                      <div className="flex gap-2">
                        <Link href={categoryPath(cat.slug)} className="btn-gold px-5 py-2.5">
                          {t("viewCollection")}
                        </Link>
                        {big && (
                          <Link href={bookingHref("car", hero?.slug)} className="btn-outline-gold px-5 py-2.5 text-white">
                            {c.categories.buttonLabel}
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
          <dl className="mt-10 grid grid-cols-2 gap-4 md:grid-cols-4">
            {c.categories.stats.map((s) => (
              <div key={s.label} className="flex flex-col-reverse rounded-2xl border border-white/10 bg-white/5 p-5 text-center">
                <dt className="mt-1 text-xs uppercase tracking-[0.15em] text-white/60">{s.label}</dt>
                <dd className="font-display text-3xl font-bold text-gold md:text-4xl">{s.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* ------------------------------------------------------------ Packages */}
      <section id="packages" className="section scroll-mt-[var(--header-h)]">
        <div className="container">
          <SectionHeading eyebrow={c.packages.eyebrow} title={c.packages.title} text={c.packages.text} />
          <Rail className="md:grid-cols-2 md:gap-6 lg:grid-cols-3">
            {packages.map((p) => (
              <PackageCard key={p.slug} p={p} whatsapp={links.pkg(p)} />
            ))}
          </Rail>
          <div className="mt-12 flex flex-col items-center justify-between gap-6 rounded-3xl border border-gold/30 bg-gold/10 p-8 text-center md:flex-row md:text-start">
            <div>
              <h3 className="font-display text-2xl font-bold">{c.packages.customTitle}</h3>
              <p className="mt-2 text-muted-foreground">{c.packages.customText}</p>
            </div>
            <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
              {wa && (
                <a href={wa} target="_blank" rel="noopener noreferrer" className="btn-whatsapp px-6 py-3">
                  <SocialIcon network="WhatsApp" className="h-5 w-5" /> {c.packages.whatsappLabel}
                </a>
              )}
              <Link href={bookingHref("package")} className="btn-dark px-6 py-3">
                {c.packages.customLabel}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------ Airport transfers */}
      <section id="airport-transfers" className="section scroll-mt-[var(--header-h)] bg-secondary/60">
        <div className="container">
          <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
            <div className="relative aspect-[4/3] overflow-hidden rounded-3xl shadow-elegant">
              <Image src={mediaUrl(c.transfers.image)} alt={c.transfers.title.replace(/\*/g, "")} fill sizes="(min-width:1024px) 45vw, 100vw" className="object-cover" />
            </div>
            <div>
              <SectionHeading eyebrow={c.transfers.eyebrow} title={c.transfers.title} text={c.transfers.text} align="start" className="mb-8 md:mb-10" />
              <ul className="grid gap-4 sm:grid-cols-2">
                {c.transfers.features.map((f) => (
                  <li key={f.title} className="flex gap-3 rounded-2xl border border-border bg-card p-4">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gold/15 text-gold">
                      <Icon name={f.icon} className="h-5 w-5" />
                    </span>
                    <span>
                      <span className="block font-semibold">{f.title}</span>
                      <span className="block text-sm text-muted-foreground">{f.text}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {transfers.map((cl) => (
              <TransferCard
                key={cl.slug}
                c={cl}
                labels={{
                  popular: tc.classes.popularLabel,
                  guests: tc.classes.guestsLabel,
                  bags: tc.classes.bagsLabel,
                  from: tc.classes.fromLabel,
                  book: tc.classes.bookLabel,
                  more: tc.classes.moreLabel,
                }}
              />
            ))}
          </div>
          <div className="mt-12 flex flex-col items-center justify-between gap-6 rounded-3xl bg-primary p-8 text-center text-white md:flex-row md:text-start">
            <div>
              <h3 className="font-display text-2xl font-bold">{c.transfers.assistanceTitle}</h3>
              <p className="mt-2 max-w-2xl text-white/70">{c.transfers.assistanceText}</p>
            </div>
            <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
              {tel && (
                <a href={tel} className="btn-outline-gold px-6 py-3 text-white">
                  <Phone className="h-4 w-4" />
                  <span dir="ltr">
                    {c.transfers.callLabel} {formatPhone(settings.PHONE)}
                  </span>
                </a>
              )}
              {wa && (
                <a href={wa} target="_blank" rel="noopener noreferrer" className="btn-whatsapp px-6 py-3">
                  <SocialIcon network="WhatsApp" className="h-5 w-5" /> {c.transfers.whatsappLabel}
                </a>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------ Off-road */}
      <section id="off-road" className="section scroll-mt-[var(--header-h)]">
        <div className="container">
          <SectionHeading eyebrow={c.offroad.eyebrow} title={c.offroad.title} text={c.offroad.text} />
          <ul className="-mt-6 mb-12 flex flex-wrap justify-center gap-3">
            {c.offroad.chips.map((chip) => (
              <li key={chip.label} className="flex items-center gap-2 rounded-full border border-gold/30 bg-gold/10 px-4 py-2 text-sm font-medium">
                <Icon name={chip.icon} className="h-4 w-4 text-gold" /> {chip.label}
              </li>
            ))}
          </ul>
          <Rail className="md:grid-cols-3 md:gap-6">
            {tours.map((p) => (
              <PackageCard key={p.slug} p={p} whatsapp={links.pkg(p)} />
            ))}
          </Rail>
          <div className="relative mt-12 overflow-hidden rounded-3xl text-white">
            <Image src="/media/dune-bashing.jpg" alt="" fill sizes="100vw" className="object-cover" />
            <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/70 to-black/40 rtl:bg-gradient-to-l" />
            <div className="relative flex flex-col items-start gap-5 p-8 md:flex-row md:items-center md:justify-between md:p-12">
              <div className="max-w-xl">
                <h3 className="font-display text-2xl font-bold md:text-3xl">{c.offroad.customTitle}</h3>
                <p className="mt-2 text-white/75">{c.offroad.customText}</p>
              </div>
              <Link href="/desert-safari" className="btn-gold px-7 py-3.5">
                {c.offroad.customLabel} <ArrowRight className="h-4 w-4 rtl:rotate-180" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------ Fleet */}
      <section id="fleet" className="section scroll-mt-[var(--header-h)] bg-primary text-white">
        <div className="container">
          <SectionHeading eyebrow={c.fleet.eyebrow} title={c.fleet.title} text={c.fleet.text} dark />
          <Rail className="lg:grid-cols-4">
            {fleet.map((v) => (
              <VehicleCard key={v.slug} v={v} dark whatsapp={links.vehicle(v)} call={links.call} />
            ))}
          </Rail>
          <div className="mt-12 flex flex-col justify-center gap-3 sm:flex-row">
            <Link href="/compare" className="btn-outline-gold px-8 py-3.5 text-white">
              {c.fleet.compareLabel}
            </Link>
            <Link href="/car-rental" className="btn-gold px-8 py-3.5">
              {c.fleet.viewAllLabel} <ArrowRight className="h-4 w-4 rtl:rotate-180" />
            </Link>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------ Why */}
      <section id="about" className="section scroll-mt-[var(--header-h)]">
        <div className="container">
          <SectionHeading eyebrow={c.why.eyebrow} title={c.why.title} text={c.why.text} />
          <FeatureGrid items={c.why.items} />
          {c.why.showTrustBadges && (
            <div className="mt-12 text-center">
              <p className="mb-4 text-sm font-semibold uppercase tracking-[0.2em] text-muted-foreground">{c.why.trustTitle}</p>
              <ul className="flex flex-wrap justify-center gap-3">
                {c.why.trustBadges.map((b) => (
                  <li key={b} className="rounded-full border border-border bg-card px-4 py-2 text-sm font-medium">
                    {b}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </section>

      {/* ------------------------------------------------------------ Blog */}
      <section id="blog" className="section scroll-mt-[var(--header-h)] bg-secondary/60">
        <div className="container">
          <SectionHeading eyebrow={c.blog.eyebrow} title={c.blog.title} text={c.blog.text} />
          <Rail className="md:grid-cols-2 md:gap-6 lg:grid-cols-3">
            {posts.map((p) => (
              <PostCard key={p.slug} p={p} locale={locale} />
            ))}
          </Rail>
          <div className="mt-10 text-center">
            <Link href="/blog" className="btn-outline-gold px-8 py-3">
              {t("allArticles")} <ArrowRight className="h-4 w-4 rtl:rotate-180" />
            </Link>
          </div>
          <div className="mt-16">
            <Newsletter title={c.blog.newsletterTitle} text={c.blog.newsletterText} placeholder={c.blog.newsletterPlaceholder} button={c.blog.newsletterButton} />
          </div>
        </div>
      </section>
      <PageFaqs path="/" locale={locale} />
    </>
  );
}
