import Image from "next/image";
import Link from "next/link";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Check, Flame, Star } from "lucide-react";
import type { Locale } from "@/lib/i18n-content";
import { getPageContent, getSiteSettings } from "@/lib/queries/site";
import { listingLinks } from "@/lib/listing-contact";
import { getPackages } from "@/lib/queries/catalog";
import { buildMetadata } from "@/lib/seo";
import { breadcrumbSchema, packageSchema } from "@/lib/schema";
import { mediaUrl } from "@/lib/url";
import { money } from "@/lib/utils";
import { Rich } from "@/components/site/Rich";
import { Icon } from "@/components/site/Icon";
import { SectionHeading } from "@/components/site/SectionHeading";
import { JsonLd } from "@/components/site/JsonLd";
import { Chips, CtaBand, FeatureGrid, HeroButtons, bookingHref } from "@/components/site/blocks";
import { PackageCard } from "@/components/site/cards";
import { Gallery, VideoBackground } from "@/components/site/media";
import { PageFaqs } from "@/components/site/PageFaqs";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  const c = await getPageContent("off-road", locale as Locale);
  return buildMetadata({ locale: locale as Locale, path: "/off-road", title: `${c.hero.title} ${c.hero.titleAccent}`, description: c.hero.text, image: c.hero.poster });
}

export default async function OffRoadPage({ params }: Props) {
  const { locale: l } = await params;
  setRequestLocale(l);
  const locale = l as Locale;
  const [c, tours, nav, settings] = await Promise.all([getPageContent("off-road", locale), getPackages(locale, "offroad-tours"), getTranslations("nav"), getSiteSettings()]);
  const links = listingLinks(settings);
  const m = c.maverick;
  const md = c.media;
  const maverickPkg = tours.find((p) => p.slug === "maverick-r-experience");

  return (
    <>
      <JsonLd data={[breadcrumbSchema([{ name: nav("home"), path: "/" }, { name: nav("safariTours"), path: "/off-road" }]), ...tours.map((p) => packageSchema(p, "/off-road"))]} />

      <section className="relative isolate flex min-h-[calc(100svh-var(--header-h))] items-center overflow-hidden bg-primary text-white">
        <VideoBackground src={c.hero.video} poster={mediaUrl(c.hero.poster)} alt={c.hero.titleAccent} />
        <div className="absolute inset-0 -z-10 bg-gradient-hero" />
        <div className="container py-20 text-center">
          <div className="mx-auto max-w-4xl animate-fade-up">
            <span className="eyebrow-dark">{c.hero.eyebrow}</span>
            <h1 className="mt-6 font-display text-5xl font-bold leading-[1] sm:text-6xl lg:text-8xl">
              {c.hero.title}
              <span className="text-gradient-gold block text-4xl sm:text-5xl lg:text-7xl">{c.hero.titleAccent}</span>
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-lg text-white/80">{c.hero.text}</p>
            <Chips items={c.hero.chips} className="mt-8" />
            <HeroButtons primary={{ href: "#tours", label: c.hero.primaryLabel }} secondary={{ href: "#contact", label: c.hero.secondaryLabel }} />
          </div>
        </div>
      </section>

      {/* Experiences */}
      <section className="section">
        <div className="container">
          <SectionHeading eyebrow={c.experiences.eyebrow} title={c.experiences.title} text={c.experiences.text} />
          <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5">
            {c.experiences.items.map((x) => (
              <li key={x.title} className="group relative aspect-[4/5] overflow-hidden rounded-3xl md:aspect-[4/3]">
                <Image src={mediaUrl(x.image)} alt={x.title} fill sizes="(min-width:768px) 33vw, 50vw" className="object-cover transition-transform duration-700 group-hover:scale-110" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />
                <div className="absolute bottom-4 start-4 end-4 text-white">
                  <p className="font-display text-lg font-semibold md:text-2xl">{x.title}</p>
                  <p className="text-xs text-gold-light md:text-sm">{x.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Pro media package */}
      <section className="section bg-primary text-white">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_0%_50%,hsl(var(--gold)/0.12),transparent_50%)]" />
        <div className="container relative">
          <SectionHeading eyebrow={md.eyebrow} title={md.title} text={md.text} dark />
          <div className="grid gap-8 lg:grid-cols-[1.4fr_1fr]">
            <div>
              <h3 className="mb-5 font-display text-2xl font-semibold text-gold">{md.includedTitle}</h3>
              <ul className="grid gap-4 sm:grid-cols-2">
                {md.items.map((it) => (
                  <li key={it.title} className="rounded-3xl border border-white/10 bg-white/5 p-5">
                    <span className="flex items-center gap-3">
                      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gold/15 text-gold">
                        <Icon name={it.icon} className="h-5 w-5" />
                      </span>
                      <span>
                        <span className="block font-semibold">{it.title}</span>
                        <span className="block text-xs text-gold-light">{it.subtitle}</span>
                      </span>
                    </span>
                    <ul className="mt-4 space-y-1.5 text-sm text-white/70">
                      {it.details.map((d) => (
                        <li key={d} className="flex items-start gap-2">
                          <Check className="mt-0.5 h-4 w-4 shrink-0 text-gold" /> {d}
                        </li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ul>
              <div className="mt-6 rounded-3xl border border-white/10 bg-white/5 p-6">
                <h3 className="font-display text-xl font-semibold text-gold">{md.editingTitle}</h3>
                <ul className="mt-4 grid gap-2 text-sm text-white/80 sm:grid-cols-2">
                  {md.editing.map((e) => (
                    <li key={e} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-gold" /> {e}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <div className="flex flex-col gap-5">
              <div className="grid grid-cols-3 gap-3">
                {md.samples.map((s) => (
                  <div key={s} className="relative aspect-[3/4] overflow-hidden rounded-2xl">
                    <Image src={mediaUrl(s)} alt="" fill sizes="(min-width:1024px) 12vw, 30vw" className="object-cover" />
                  </div>
                ))}
              </div>
              <div className="rounded-3xl border border-gold/40 bg-gradient-to-br from-gold/20 to-transparent p-7 text-center">
                <span className="rounded-full bg-gradient-luxury px-3 py-1 text-xs font-bold text-ink">{md.badge}</span>
                <p className="mt-4 font-display text-5xl font-bold text-gold">
                  <span className="text-xl">AED </span>
                  {money(md.price)}
                </p>
                <p className="mt-1 text-sm text-white/70">{md.priceNote}</p>
                <p className="mt-5 text-sm font-semibold">{md.perfectForTitle}</p>
                <ul className="mt-3 flex flex-wrap justify-center gap-2">
                  {md.perfectFor.map((p) => (
                    <li key={p} className="rounded-full bg-white/10 px-3 py-1 text-xs">
                      {p}
                    </li>
                  ))}
                </ul>
                <Link href={`/booking?type=package&item=maverick-r-experience&media=1`} className="btn-gold mt-6 w-full py-3.5">
                  {md.buttonLabel}
                </Link>
                <p className="mt-4 text-xs text-white/60">{md.footnote}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Maverick R */}
      <section className="section">
        <div className="container">
          <div className="mb-12 text-center">
            <span className="eyebrow">
              <Flame className="h-3.5 w-3.5" /> {m.eyebrow.replace(/^🔥\s*/, "")}
            </span>
            <h2 className="section-title mt-5">
              <Rich text={m.title} />
            </h2>
            <p className="mt-3 text-muted-foreground">{m.subtitle}</p>
          </div>
          <div className="grid gap-10 lg:grid-cols-2 lg:items-start">
            <div className="relative min-w-0">
              <Gallery images={m.images.map(mediaUrl)} alt={m.title.replace(/\*/g, "")} aspect="aspect-[4/3]" />
              <span className="absolute start-4 top-4 rounded-full bg-gradient-luxury px-3 py-1 text-xs font-bold text-ink">{m.imageBadge}</span>
              <span className="absolute end-4 top-4 rounded-full bg-red-600 px-3 py-1 text-xs font-bold text-white">{m.discountLabel}</span>
            </div>
            <div>
              <p className="flex items-center gap-2 text-sm font-semibold text-gold-dark">
                <Star className="h-4 w-4 fill-gold text-gold" /> {m.ratedLabel}
              </p>
              <h3 className="mt-2 font-display text-3xl font-bold">{m.heading}</h3>
              <p className="mt-3 leading-relaxed text-muted-foreground">{m.text}</p>
              <dl className="mt-6 grid grid-cols-2 gap-3">
                {m.specs.map((s) => (
                  <div key={s.label} className="flex items-center gap-3 rounded-2xl border border-border bg-card p-4">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gold/15 text-gold">
                      <Icon name={s.icon} className="h-5 w-5" />
                    </span>
                    <div className="flex flex-col-reverse">
                      <dt className="text-xs text-muted-foreground">{s.label}</dt>
                      <dd className="font-semibold">{s.value}</dd>
                    </div>
                  </div>
                ))}
              </dl>
              <h4 className="mt-7 font-semibold">{m.includedTitle}</h4>
              <ul className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
                {m.included.map((i) => (
                  <li key={i} className="flex items-start gap-2 text-foreground/80">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-gold" /> {i}
                  </li>
                ))}
              </ul>
              <div className="mt-7 rounded-3xl bg-primary p-6 text-white">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <p className="text-sm text-white/50 line-through">AED {money(m.oldPrice)}</p>
                    <p className="font-display text-4xl font-bold text-gold">
                      <span className="text-lg">AED </span>
                      {money(m.price)}
                    </p>
                    <p className="text-sm text-white/60">{m.priceNote}</p>
                  </div>
                  <span className="rounded-full bg-green-600/90 px-3 py-1 text-xs font-bold">{m.saveLabel}</span>
                </div>
                <Link href={bookingHref("package", maverickPkg?.slug ?? "maverick-r-experience")} className="btn-gold mt-5 w-full py-3.5">
                  {m.buttonLabel}
                </Link>
                <p className="mt-3 text-center text-xs text-white/60">{m.footnote}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Activities */}
      <section className="border-y border-border bg-secondary/60 py-12">
        <ul className="container grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {c.activities.map((a) => (
            <li key={a.title} className="text-center">
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gold/15 text-gold">
                <Icon name={a.icon} className="h-6 w-6" />
              </span>
              <p className="mt-3 font-semibold">{a.title}</p>
              <p className="text-xs text-muted-foreground">{a.text}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* Tours */}
      <section id="tours" className="section scroll-mt-[var(--header-h)]">
        <div className="container">
          <SectionHeading eyebrow={c.tours.eyebrow} title={c.tours.title} text={c.tours.text} />
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {tours.map((p) => (
              <PackageCard key={p.slug} p={p} whatsapp={links.pkg(p)} />
            ))}
          </div>
        </div>
      </section>

      <section className="section bg-secondary/60">
        <div className="container">
          <SectionHeading title={c.why.title} />
          <FeatureGrid items={c.why.items} variant="plain" />
        </div>
      </section>

      <PageFaqs path="/off-road" locale={locale} />
      <CtaBand title={c.cta.title} text={c.cta.text} image="/media/buggy-6.jpg">
        <HeroButtons primary={{ href: "/desert-safari", label: c.cta.buttonLabel }} />
      </CtaBand>
    </>
  );
}
