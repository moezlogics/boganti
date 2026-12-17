import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ChevronDown, Phone, Plane } from "lucide-react";
import type { Locale } from "@/lib/i18n-content";
import { getPageContent, getSiteSettings } from "@/lib/queries/site";
import { getTransfers } from "@/lib/queries/catalog";
import { buildMetadata } from "@/lib/seo";
import { breadcrumbSchema, transferSchema } from "@/lib/schema";
import { mediaUrl } from "@/lib/url";
import { formatPhone, telLink, waLink } from "@/lib/whatsapp";
import { Rich } from "@/components/site/Rich";
import { SectionHeading } from "@/components/site/SectionHeading";
import { JsonLd } from "@/components/site/JsonLd";
import { CtaBand, FeatureGrid, HeroButtons, PageHero, Stats, bookingHref } from "@/components/site/blocks";
import { TransferCard } from "@/components/site/cards";
import { PageFaqs } from "@/components/site/PageFaqs";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  const c = await getPageContent("airport-transfers", locale as Locale);
  return buildMetadata({ locale: locale as Locale, path: "/airport-transfers", title: `${c.hero.title} ${c.hero.titleAccent}`, description: c.hero.text, image: c.hero.image });
}

export default async function AirportTransfersPage({ params }: Props) {
  const { locale: l } = await params;
  setRequestLocale(l);
  const locale = l as Locale;
  const [c, settings, classes, nav] = await Promise.all([getPageContent("airport-transfers", locale), getSiteSettings(), getTransfers(locale), getTranslations("nav")]);
  const wa = waLink(settings.WHATSAPP, settings.WHATSAPP_MESSAGE);
  const tel = telLink(settings.PHONE);
  const labels = {
    popular: c.classes.popularLabel,
    guests: c.classes.guestsLabel,
    bags: c.classes.bagsLabel,
    from: c.classes.fromLabel,
    book: c.classes.bookLabel,
    more: c.classes.moreLabel,
  };

  return (
    <>
      <JsonLd
        data={[
          breadcrumbSchema([{ name: nav("home"), path: "/" }, { name: nav("airportTransfers"), path: "/airport-transfers" }]),
          transferSchema(classes, c.airports.items),
        ]}
      />
      <PageHero image={mediaUrl(c.hero.image)} imageAlt={c.hero.title} eyebrow={c.hero.eyebrow} title={c.hero.title} titleAccent={c.hero.titleAccent} text={c.hero.text} size="full">
        <HeroButtons primary={{ href: bookingHref("transfer"), label: c.hero.primaryLabel }} />
        <dl className="mx-auto mt-12 grid max-w-4xl grid-cols-2 gap-3 md:grid-cols-4">
          {c.hero.stats.map((s) => (
            <div key={s.label} className="glass flex flex-col-reverse rounded-2xl p-4">
              <dt className="mt-1 text-xs text-white/60">{s.label}</dt>
              <dd className="font-display text-2xl font-bold text-gold md:text-3xl">{s.value}</dd>
            </div>
          ))}
        </dl>
        <a href="#classes" className="mt-10 inline-flex flex-col items-center gap-1 text-xs uppercase tracking-[0.2em] text-white/60 hover:text-gold">
          {c.hero.scrollLabel}
          <ChevronDown className="h-5 w-5 animate-bounce" />
        </a>
      </PageHero>

      <section id="classes" className="section scroll-mt-[var(--header-h)]">
        <div className="container">
          <SectionHeading eyebrow={c.classes.eyebrow} title={c.classes.title} text={c.classes.text} />
          <div className="grid gap-6 pt-3 sm:grid-cols-2 lg:grid-cols-4">
            {classes.map((cl) => (
              <TransferCard key={cl.slug} c={cl} labels={labels} />
            ))}
          </div>
        </div>
      </section>

      <section className="section bg-primary text-white">
        <div className="container grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
          <div className="relative aspect-[4/3] overflow-hidden rounded-3xl">
            <Image src={mediaUrl(c.style.image)} alt={c.style.title.replace(/\*/g, "")} fill sizes="(min-width:1024px) 45vw, 100vw" className="object-cover" />
          </div>
          <div>
            <h2 className="section-title">
              <Rich text={c.style.title} />
            </h2>
            <p className="mt-5 text-lg text-white/75">{c.style.text}</p>
            <ul className="mt-8 grid grid-cols-2 gap-3">
              {c.style.brands.map((b) => (
                <li key={b} className="rounded-2xl border border-white/10 bg-white/5 px-4 py-4 text-center font-display text-lg font-semibold">
                  {b}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <SectionHeading eyebrow={c.airports.eyebrow} title={c.airports.title} text={c.airports.text} />
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {c.airports.items.map((a) => (
              <li key={a.code} className="rounded-3xl border border-border bg-card p-6 shadow-card">
                <span className="flex items-center justify-between">
                  <span className="font-display text-4xl font-bold text-gold">{a.code}</span>
                  <Plane className="h-6 w-6 text-gold" />
                </span>
                <p className="mt-3 font-semibold">{a.name}</p>
                <p className="mt-1 text-sm text-muted-foreground">{a.terminals}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section bg-secondary/60">
        <div className="container">
          <SectionHeading title={c.why.title} text={c.why.text} />
          <FeatureGrid items={c.why.items} columns={6} variant="plain" />
        </div>
      </section>

      <PageFaqs path="/airport-transfers" locale={locale} />
      <CtaBand title={c.cta.title} text={c.cta.text} image="/media/dubai-airport-transfer.jpg">
        <HeroButtons primary={{ href: bookingHref("transfer"), label: c.cta.buttonLabel }} secondary={wa ? { href: wa, label: c.cta.whatsappLabel, icon: "whatsapp" } : undefined} />
        {tel && (
          <p className="mt-8 text-white/70">
            {c.cta.bookingLineLabel}:{" "}
            <a href={tel} className="inline-flex items-center gap-1.5 font-semibold text-gold hover:underline" dir="ltr">
              <Phone className="h-4 w-4" /> {formatPhone(settings.PHONE)}
            </a>
          </p>
        )}
      </CtaBand>
    </>
  );
}
