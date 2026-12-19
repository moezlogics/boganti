import Image from "next/image";
import Link from "next/link";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Check, ChevronDown, Phone, Star, Users, Zap } from "lucide-react";
import type { Locale } from "@/lib/i18n-content";
import { getPageContent, getSiteSettings } from "@/lib/queries/site";
import { getPackageBySlug, getTestimonials, getVehicles } from "@/lib/queries/catalog";
import { buildMetadata } from "@/lib/seo";
import { breadcrumbSchema, packageSchema, vehicleSchema } from "@/lib/schema";
import { mediaUrl } from "@/lib/url";
import { cn, money } from "@/lib/utils";
import { formatPhone, telLink, waLink } from "@/lib/whatsapp";
import { listingLinks } from "@/lib/listing-contact";
import { Rich } from "@/components/site/Rich";
import { Icon } from "@/components/site/Icon";
import { SectionHeading } from "@/components/site/SectionHeading";
import { JsonLd } from "@/components/site/JsonLd";
import { SocialIcon } from "@/components/site/SocialIcon";
import { Stats, bookingHref, Rail } from "@/components/site/blocks";
import { ReviewCard } from "@/components/site/cards";
import { Gallery, VideoBackground, VideoButton } from "@/components/site/media";
import { PageFaqs } from "@/components/site/PageFaqs";

type Props = { params: Promise<{ locale: string }> };

/** The evening safari is the product this page sells. */
const SAFARI_SLUG = "evening-desert-safari";

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  const c = await getPageContent("desert-safari", locale as Locale);
  return buildMetadata({ locale: locale as Locale, path: "/desert-safari", title: `${c.hero.title} ${c.hero.titleAccent}`, description: c.hero.text, image: c.hero.poster });
}

export default async function DesertSafariPage({ params }: Props) {
  const { locale: l } = await params;
  setRequestLocale(l);
  const locale = l as Locale;
  const [c, settings, buggies, reviews, safari, nav, t] = await Promise.all([
    getPageContent("desert-safari", locale),
    getSiteSettings(),
    getVehicles(locale, { buggies: true }),
    getTestimonials(locale, "desert-safari"),
    getPackageBySlug(SAFARI_SLUG, locale),
    getTranslations("nav"),
    getTranslations("common"),
  ]);
  const wa = waLink(settings.WHATSAPP, settings.WHATSAPP_MESSAGE);
  const tel = telLink(settings.PHONE);
  const links = listingLinks(settings);
  const h = c.hero;
  const ai = c.allInclusive;
  const bookSafari = bookingHref("package", safari?.slug ?? SAFARI_SLUG);

  return (
    <>
      <JsonLd
        data={[
          breadcrumbSchema([{ name: nav("home"), path: "/" }, { name: nav("desertTours"), path: "/desert-safari" }]),
          ...(safari ? [packageSchema(safari, "/desert-safari")] : []),
          ...buggies.map((v) => vehicleSchema(v)),
        ]}
      />

      {/* Hero */}
      <section className="relative isolate flex min-h-[calc(100svh-var(--header-h))] items-center overflow-hidden bg-primary text-white">
        <VideoBackground src={h.video} poster={mediaUrl(h.poster)} alt={`${h.title} ${h.titleAccent}`} />
        <div className="absolute inset-0 -z-10 bg-gradient-hero" />
        <div className="container py-16 text-center">
          <div className="mx-auto max-w-4xl animate-fade-up">
            {h.showUrgency && h.urgencyText && <p className="mx-auto mb-5 w-fit rounded-full bg-red-600 px-4 py-1.5 text-sm font-bold">{h.urgencyText}</p>}
            <span className="eyebrow-dark">
              <Star className="h-3.5 w-3.5 fill-gold" /> {h.eyebrow}
            </span>
            <h1 className="mt-6 font-display text-5xl font-bold leading-[0.95] sm:text-7xl lg:text-8xl">
              {h.title}
              <span className="text-gradient-gold block">{h.titleAccent}</span>
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-lg text-white/80">{h.text}</p>
            <Stats items={h.stats} className="mt-8" />
            <div className="glass mx-auto mt-10 max-w-md rounded-3xl p-6">
              <p className="flex items-baseline justify-center gap-3">
                <span className="text-lg text-white/50 line-through">AED {money(h.oldPrice)}</span>
                <span className="font-display text-5xl font-bold text-gold">
                  <span className="text-xl">AED </span>
                  {money(h.price)}
                </span>
              </p>
              {h.saveLabel && <p className="mt-2 text-sm font-semibold text-gold-light">{h.saveLabel}</p>}
              <Link href={bookSafari} className="btn-gold mt-5 w-full py-4 text-base">
                {h.buttonLabel}
              </Link>
              {h.footnote && <p className="mt-3 text-xs text-white/60">{h.footnote}</p>}
            </div>
          </div>
        </div>
        <a href="#trust" className="absolute bottom-5 start-1/2 hidden -translate-x-1/2 flex-col items-center gap-1 text-xs uppercase tracking-[0.2em] text-white/60 hover:text-gold md:flex rtl:translate-x-1/2">
          {h.scrollLabel}
          <ChevronDown className="h-5 w-5 animate-bounce" />
        </a>
      </section>

      {/* Trust strip */}
      <section id="trust" className="border-b border-border bg-card">
        <ul className="container grid grid-cols-2 gap-y-2 py-6 md:grid-cols-4">
          {c.trust.map((x) => (
            <li key={x.title} className="flex items-center gap-3 px-2 py-2 md:justify-center">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gold/15 text-gold">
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

      {/* Buggies */}
      {buggies.length > 0 && (
        <section id="buggies" className="section scroll-mt-[var(--header-h)] bg-primary text-white">
          <div className="container">
            <SectionHeading eyebrow={c.buggies.eyebrow} title={c.buggies.title} text={c.buggies.text} dark />
            <div className="grid gap-8 lg:grid-cols-2">
              {buggies.map((v, i) => (
                <article key={v.slug} id={v.slug} className={cn("scroll-mt-28 overflow-hidden rounded-3xl border bg-white/5", i === 0 ? "border-gold/60" : "border-white/10")}>
                  <div className="relative">
                    <Gallery images={v.images.map(mediaUrl)} alt={v.name} aspect="aspect-[16/11]" />
                    <span className={cn("absolute start-4 top-4 rounded-full px-3 py-1 text-xs font-bold", i === 0 ? "bg-red-600 text-white" : "bg-gradient-luxury text-ink")}>
                      {i === 0 ? c.buggies.popularLabel : c.buggies.bestValueLabel}
                    </span>
                    {v.video && <VideoButton src={v.video} label={`${c.journey.watchLabel}: ${v.name}`} text={c.journey.watchLabel} className="absolute end-4 top-4" />}
                  </div>
                  <div className="p-6 md:p-7">
                    <p className="text-sm text-gold-light">{v.tagline}</p>
                    <h3 className="mt-1 font-display text-2xl font-bold md:text-3xl">{v.name}</h3>
                    <p className="mt-3 text-sm leading-relaxed text-white/70">{v.description}</p>
                    <ul className="mt-4 flex flex-wrap gap-2">
                      {v.horsepower ? (
                        <li className="flex items-center gap-1.5 rounded-full bg-gold/15 px-3 py-1 text-xs font-semibold text-gold">
                          <Zap className="h-3.5 w-3.5" /> {v.horsepower} HP
                        </li>
                      ) : null}
                      {v.seats ? (
                        <li className="flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs">
                          <Users className="h-3.5 w-3.5" /> {v.seats} {t("seats")}
                        </li>
                      ) : null}
                      {v.features
                        .filter((f) => !/HP|حصان|Seater|مقعد|مقاعد/.test(f))
                        .map((f) => (
                          <li key={f} className="rounded-full bg-white/10 px-3 py-1 text-xs">
                            {f}
                          </li>
                        ))}
                    </ul>
                    <div className="mt-6 grid grid-cols-2 gap-3">
                      {[
                        { label: t("minutes30"), price: v.price30Min },
                        { label: t("minutes60"), price: v.price60Min },
                      ]
                        .filter((p) => p.price)
                        .map((p) => (
                          <div key={p.label} className="rounded-2xl border border-white/10 bg-black/20 p-4 text-center">
                            <p className="text-xs uppercase tracking-wider text-white/50">{p.label}</p>
                            <p className="mt-1 font-display text-2xl font-bold text-gold">
                              <span className="text-sm">AED </span>
                              {money(p.price)}
                            </p>
                          </div>
                        ))}
                    </div>
                    <div className="mt-6 flex gap-3">
                      <Link href={bookingHref("buggy", v.slug)} className="btn-gold flex-1 py-3.5">
                        {c.buggies.bookLabel}
                      </Link>
                      {links.vehicle(v) && (
                        <a
                          href={links.vehicle(v)!}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`${t("whatsapp")}: ${v.name}`}
                          className="btn-whatsapp w-14 shrink-0 px-0 py-3.5"
                        >
                          <SocialIcon network="WhatsApp" className="h-5 w-5" />
                        </a>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Falcon band */}
      {c.falcon.images.length > 0 && (
        <section className="section">
          <div className="container">
            <div className="grid gap-4 md:grid-cols-2">
              {c.falcon.images.map((src, i) => (
                <div key={src} className="relative aspect-[4/3] overflow-hidden rounded-3xl">
                  <Image src={mediaUrl(src)} alt={c.falcon.labels[i] ?? ""} fill sizes="(min-width:768px) 50vw, 100vw" className="object-cover" />
                </div>
              ))}
            </div>
            <div className="mt-6 flex flex-col items-center justify-between gap-4 sm:flex-row">
              <ul className="flex flex-wrap gap-2">
                {c.falcon.labels.map((x) => (
                  <li key={x} className="rounded-full border border-gold/30 bg-gold/10 px-4 py-1.5 text-sm font-medium">
                    {x}
                  </li>
                ))}
              </ul>
              <Link href={bookSafari} className="btn-gold px-8 py-3">
                {c.falcon.buttonLabel}
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* All inclusive */}
      <section className="section bg-primary text-white">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,hsl(var(--gold)/0.15),transparent_55%)]" />
        <div className="container relative">
          <div className="mx-auto mb-12 max-w-3xl text-center">
            <span className="eyebrow-dark">{ai.eyebrow}</span>
            <h2 className="mt-5 font-display text-4xl font-bold md:text-6xl">
              {ai.title}
              <span className="text-gradient-gold block text-3xl md:text-5xl">{ai.titleAccent}</span>
            </h2>
            <p className="mt-4 text-white/70">{ai.text}</p>
            <Stats items={ai.stats} className="mt-8" />
          </div>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {ai.items.map((it) => (
              <li key={it.title} className="rounded-2xl border border-white/10 bg-white/5 p-4 text-center transition hover:border-gold/40">
                <span className="text-3xl" aria-hidden>
                  {it.emoji}
                </span>
                <p className="mt-2 text-sm font-semibold">{it.title}</p>
                <p className="text-xs text-white/55">{it.text}</p>
              </li>
            ))}
          </ul>
          <div className="mx-auto mt-12 flex max-w-2xl flex-col items-center gap-5 rounded-3xl border border-gold/40 bg-gold/10 p-7 text-center sm:flex-row sm:justify-between sm:text-start">
            <div>
              <p className="text-sm text-white/70">{ai.priceLabel}</p>
              <p className="flex items-baseline justify-center gap-3 sm:justify-start">
                <span className="text-white/50 line-through">AED {money(ai.oldPrice)}</span>
                <span className="font-display text-4xl font-bold text-gold">AED {money(ai.price)}</span>
              </p>
            </div>
            <Link href={bookSafari} className="btn-gold w-full px-8 py-4 sm:w-auto">
              {ai.buttonLabel}
            </Link>
          </div>
        </div>
      </section>

      {/* Visual journey */}
      <section className="section">
        <div className="container">
          <SectionHeading eyebrow={c.journey.eyebrow} title={c.journey.title} />
          <ol className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {c.journey.items.map((j, i) => (
              <li key={j.title} className={cn("group overflow-hidden rounded-3xl border border-border bg-card shadow-card", i === 0 && "sm:col-span-2 lg:col-span-1")}>
                <div className="relative aspect-[16/11] overflow-hidden">
                  <Image src={mediaUrl(j.image)} alt={j.title} fill sizes="(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw" className="object-cover transition-transform duration-700 group-hover:scale-105" />
                  <span className="absolute start-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-gradient-luxury font-display font-bold text-ink">{i + 1}</span>
                  {j.video && <VideoButton src={j.video} label={`${c.journey.watchLabel}: ${j.title}`} text={c.journey.watchLabel} className="absolute end-4 top-4" />}
                </div>
                <div className="p-5">
                  <h3 className="font-display text-xl font-semibold">{j.title}</h3>
                  <p className="mt-2 text-sm text-muted-foreground">{j.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Reviews */}
      {reviews.length > 0 && (
        <section className="section bg-secondary/60">
          <div className="container">
            <SectionHeading eyebrow={c.reviews.eyebrow} title={c.reviews.title} />
            <Rail className="md:grid-cols-3 md:gap-6">
              {reviews.map((r) => (
                <ReviewCard key={r.id} r={r} />
              ))}
            </Rail>
          </div>
        </section>
      )}

      {/* CTA */}
      <PageFaqs path="/desert-safari" locale={locale} />

      <section className="relative isolate overflow-hidden bg-primary py-20 text-white md:py-28">
        <Image src={mediaUrl(c.cta.image)} alt="" fill sizes="100vw" className="-z-20 object-cover opacity-40" />
        <div className="container grid items-center gap-10 lg:grid-cols-[1.3fr_0.7fr]">
          <div>
            <span className="eyebrow-dark">{c.cta.eyebrow}</span>
            <h2 className="mt-5 font-display text-4xl font-bold md:text-5xl">
              <Rich text={c.cta.title} />
            </h2>
            <p className="mt-4 max-w-xl text-white/75">{c.cta.text}</p>
            <ul className="mt-6 grid gap-2 sm:grid-cols-2">
              {c.cta.checklist.map((x) => (
                <li key={x} className="flex items-center gap-2 text-sm">
                  <Check className="h-4 w-4 text-gold" /> {x}
                </li>
              ))}
            </ul>
          </div>
          <div className="glass relative rounded-3xl p-7 text-center">
            {c.cta.badge && <span className="absolute -top-3 end-6 rounded-full bg-red-600 px-3 py-1 text-xs font-bold">{c.cta.badge}</span>}
            <Link href={bookSafari} className="btn-gold w-full py-4 text-base">
              {c.cta.buttonLabel}
            </Link>
            <div className="mt-3 grid grid-cols-2 gap-3">
              {tel && (
                <a href={tel} className="btn-outline-gold py-3 text-white">
                  <Phone className="h-4 w-4" /> {c.cta.callLabel}
                </a>
              )}
              {wa && (
                <a href={wa} target="_blank" rel="noopener noreferrer" className="btn-whatsapp py-3">
                  <SocialIcon network="WhatsApp" className="h-4 w-4" /> {c.cta.whatsappLabel}
                </a>
              )}
            </div>
            {tel && (
              <p className="mt-4 text-sm text-white/60" dir="ltr">
                {formatPhone(settings.PHONE)}
              </p>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
