import { categoryPath } from "@/lib/category-path";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowLeft, Check, Fuel, Gauge, Luggage, Phone, Settings2, Shield, Timer, Users, Zap, CalendarDays, Cog } from "lucide-react";
import type { Locale } from "@/lib/i18n-content";
import { getSiteSettings } from "@/lib/queries/site";
import { getAllVehicleSlugs, getVehicle, getVehicles } from "@/lib/queries/catalog";
import { buildMetadata, plainText } from "@/lib/seo";
import { breadcrumbSchema, vehicleSchema } from "@/lib/schema";
import { mediaUrl } from "@/lib/url";
import { money } from "@/lib/utils";
import { formatPhone } from "@/lib/whatsapp";
import { listingLinks } from "@/lib/listing-contact";
import { JsonLd } from "@/components/site/JsonLd";
import { SocialIcon } from "@/components/site/SocialIcon";
import { Breadcrumbs, bookingHref } from "@/components/site/blocks";
import { VehicleCard } from "@/components/site/cards";
import { Gallery, VideoButton } from "@/components/site/media";
import { ShareButton, StickyBookBar } from "@/components/site/StickyBookBar";

type Props = { params: Promise<{ locale: string; slug: string }> };

export async function generateStaticParams() {
  return (await getAllVehicleSlugs()).map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props) {
  const { locale, slug } = await params;
  const v = await getVehicle(slug, locale as Locale);
  if (!v) return {};
  const ar = locale === "ar";
  // Arabic falls back to an Arabic title pattern when no translated SEO title is set.
  const priceBit = v.pricePerDay
    ? ar
      ? ` ابتداءً من ${money(v.pricePerDay)} درهم يومياً`
      : ` from AED ${money(v.pricePerDay)}/day`
    : v.price30Min
      ? ar
        ? ` ابتداءً من ${money(v.price30Min)} درهم`
        : ` from AED ${money(v.price30Min)}`
      : "";
  return buildMetadata({
    locale: locale as Locale,
    path: `/vehicle/${v.slug}`,
    title: v.seoTitle || (ar ? `استئجار ${v.name} في دبي` : `Rent ${v.name} in Dubai`),
    description: v.seoDescription || plainText(`${v.tagline ? v.tagline + ". " : ""}${v.description ?? ""}`, 150) + priceBit,
    image: v.images[0],
  });
}

export default async function VehiclePage({ params }: Props) {
  const { locale: l, slug } = await params;
  setRequestLocale(l);
  const locale = l as Locale;
  const v = await getVehicle(slug, locale);
  if (!v) notFound();
  const [settings, all, t, tv, nav] = await Promise.all([getSiteSettings(), getVehicles(locale), getTranslations("common"), getTranslations("vehicle"), getTranslations("nav")]);

  const isBuggy = !!(v.price30Min || v.price60Min);
  const cat = v.categories.find((c) => c.slug !== "off-road") ?? v.categories[0];
  const related = all.filter((x) => x.slug !== v.slug && x.categories.some((c) => v.categories.some((d) => d.slug === c.slug))).slice(0, 4);
  const links = listingLinks(settings);
  const wa = links.vehicle(v);
  const tel = links.call;
  const backHref = isBuggy ? "/desert-safari#buggies" : cat ? categoryPath(cat.slug) : "/car-rental";

  const specs = [
    { icon: Zap, label: t("power"), value: v.horsepower ? `${v.horsepower} HP` : null },
    { icon: Gauge, label: t("topSpeed"), value: v.topSpeed },
    { icon: Timer, label: t("acceleration"), value: v.acceleration },
    { icon: Cog, label: tv("engine"), value: v.engine },
    { icon: Users, label: t("seats"), value: v.seats ? String(v.seats) : null },
    { icon: Luggage, label: tv("bags"), value: v.bags ? String(v.bags) : null },
    { icon: Settings2, label: tv("transmission"), value: v.transmission },
    { icon: Fuel, label: tv("fuelType"), value: v.fuelType },
    { icon: CalendarDays, label: tv("modelYear"), value: v.year ? String(v.year) : null },
  ].filter((s) => s.value);

  const prices = isBuggy
    ? [
        { label: t("minutes30"), value: v.price30Min },
        { label: t("minutes60"), value: v.price60Min },
      ]
    : [
        { label: t("day"), value: v.pricePerDay },
        { label: t("hour"), value: v.pricePerHour },
      ];
  const firstPrice = prices.find((p) => p.value);

  return (
    <>
      <JsonLd
        data={[
          vehicleSchema(v),
          breadcrumbSchema([
            { name: nav("home"), path: "/" },
            ...(isBuggy ? [{ name: nav("desertTours"), path: "/desert-safari" }] : cat ? [{ name: cat.name, path: categoryPath(cat.slug) }] : []),
            { name: v.name, path: `/vehicle/${v.slug}` },
          ]),
        ]}
      />
      <section className="bg-secondary/50 pb-14 pt-6 md:pb-20 md:pt-10">
        <div className="container">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <Breadcrumbs
              items={[
                { name: nav("home"), href: "/" },
                ...(isBuggy ? [{ name: nav("desertTours"), href: "/desert-safari" }] : cat ? [{ name: cat.name, href: categoryPath(cat.slug) }] : []),
                { name: v.name },
              ]}
            />
            <Link href={backHref} className="inline-flex items-center gap-2 py-2 text-sm font-medium text-muted-foreground hover:text-gold-dark">
              <ArrowLeft className="h-4 w-4 rtl:rotate-180" /> {t("backToFleet")}
            </Link>
          </div>

          <div className="grid gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-12">
            <div className="relative">
              <Gallery images={v.images.map(mediaUrl)} alt={v.name} priority />
              <div className="absolute end-4 top-4 flex items-center gap-2">
                {v.video && <VideoButton src={v.video} label={`${t("watch")}: ${v.name}`} text={t("watch")} />}
                <ShareButton title={v.name} />
              </div>
            </div>

            <div>
              <div className="flex flex-wrap gap-2">
                {v.typeLabel && <span className="rounded-full bg-gold/15 px-3 py-1 text-xs font-semibold text-gold-dark">{isBuggy ? tv("offRoadVehicle") : v.typeLabel}</span>}
                {v.badge && <span className="rounded-full bg-gradient-luxury px-3 py-1 text-xs font-bold text-ink">{v.badge}</span>}
                {v.available && (
                  <span className="flex items-center gap-1.5 rounded-full bg-green-600/10 px-3 py-1 text-xs font-semibold text-green-700">
                    <span className="h-1.5 w-1.5 rounded-full bg-green-600" /> {t("available")}
                  </span>
                )}
              </div>
              <h1 className="mt-4 font-display text-4xl font-bold leading-tight md:text-5xl">{v.name}</h1>
              {v.tagline && <p className="mt-2 text-lg text-muted-foreground">{v.tagline}</p>}

              <div className="mt-6 grid grid-cols-2 gap-3">
                {prices
                  .filter((p) => p.value)
                  .map((p) => (
                    <div key={p.label} className="rounded-2xl border border-gold/30 bg-card p-4">
                      <p className="text-xs uppercase tracking-wider text-muted-foreground">{p.label}</p>
                      <p className="mt-1 font-display text-3xl font-bold text-gold-dark">
                        <span className="text-base">AED </span>
                        {money(p.value)}
                      </p>
                    </div>
                  ))}
              </div>

              <div className="mt-6 grid gap-3">
                <Link href={bookingHref(isBuggy ? "buggy" : "car", v.slug)} className="btn-gold w-full py-4 text-base">
                  {t("bookNow")}
                </Link>
                {(wa || tel) && (
                  <div className="flex gap-3">
                    {wa && (
                      <a href={wa} target="_blank" rel="noopener noreferrer" className="btn-whatsapp flex-1 py-3.5 text-base">
                        <SocialIcon network="WhatsApp" className="h-5 w-5" /> {t("whatsapp")}
                      </a>
                    )}
                    {tel && (
                      <a href={tel} className="btn-dark flex-1 py-3.5 text-base">
                        <Phone className="h-5 w-5" /> {t("call")}
                        <span className="hidden xl:inline" dir="ltr">
                          {formatPhone(settings.PHONE)}
                        </span>
                      </a>
                    )}
                  </div>
                )}
              </div>
              {!isBuggy && (
                <Link href={`/compare?ids=${v.slug}`} className="mt-1.5 inline-flex py-2 text-sm font-medium text-gold-dark hover:underline">
                  + {tv("compare")}
                </Link>
              )}

              <div className="mt-6 flex gap-3 rounded-2xl bg-primary p-5 text-white">
                <Shield className="h-6 w-6 shrink-0 text-gold" />
                <div>
                  <p className="font-semibold">{tv("insuranceTitle")}</p>
                  <p className="mt-1 text-sm text-white/70">{tv("insuranceText")}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-12 grid gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-12">
            <div className="space-y-8">
              {v.description && (
                <section>
                  <h2 className="font-display text-2xl font-semibold">{tv("about")}</h2>
                  <p className="mt-3 whitespace-pre-line leading-relaxed text-foreground/80">{v.description}</p>
                </section>
              )}
              {(v.features.length > 0 || v.highlights.length > 0) && (
                <section>
                  <h2 className="font-display text-2xl font-semibold">{tv("features")}</h2>
                  <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                    {[...v.highlights, ...v.features].map((f) => (
                      <li key={f} className="flex items-center gap-3 rounded-xl border border-border bg-card p-3 text-sm">
                        <Check className="h-4 w-4 shrink-0 text-gold" /> {f}
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </div>
            {specs.length > 0 && (
              <section className="self-start rounded-3xl border border-border bg-card p-6 shadow-card">
                <h2 className="font-display text-2xl font-semibold">{tv("specifications")}</h2>
                <dl className="mt-4 divide-y divide-border">
                  {specs.map((s) => (
                    <div key={s.label} className="flex items-center justify-between gap-4 py-3 text-sm">
                      <dt className="flex items-center gap-2.5 text-muted-foreground">
                        <s.icon className="h-4 w-4 text-gold" /> {s.label}
                      </dt>
                      <dd className="text-end font-semibold">{s.value}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            )}
          </div>
        </div>
      </section>

      {related.length > 0 && (
        <section className="section">
          <div className="container">
            <h2 className="mb-8 font-display text-3xl font-bold">{tv("related")}</h2>
            <div className="grid gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-4">
              {related.map((r) => (
                <VehicleCard key={r.slug} v={r} whatsapp={links.vehicle(r)} call={tel} />
              ))}
            </div>
          </div>
        </section>
      )}
      <StickyBookBar
        price={firstPrice?.value ? money(firstPrice.value) : null}
        unit={firstPrice ? (isBuggy ? firstPrice.label : t("perDay")) : undefined}
        bookHref={bookingHref(isBuggy ? "buggy" : "car", v.slug)}
        bookLabel={t("bookNow")}
        whatsapp={wa}
        call={tel}
      />
    </>
  );
}
