import Image from "next/image";
import Link from "next/link";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowRight, Check, Sparkles } from "lucide-react";
import type { Locale } from "@/lib/i18n-content";
import { getPageContent, getSiteSettings } from "@/lib/queries/site";
import { getCategories, getPackages } from "@/lib/queries/catalog";
import { buildMetadata } from "@/lib/seo";
import { breadcrumbSchema } from "@/lib/schema";
import { mediaUrl } from "@/lib/url";
import { cn, money } from "@/lib/utils";
import { formatPhone, telLink } from "@/lib/whatsapp";
import { SectionHeading } from "@/components/site/SectionHeading";
import { JsonLd } from "@/components/site/JsonLd";
import { Chips, CtaBand, FeatureGrid, HeroButtons, PageHero, bookingHref } from "@/components/site/blocks";
import { PageFaqs } from "@/components/site/PageFaqs";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  const c = await getPageContent("car-rental", locale as Locale);
  return buildMetadata({ locale: locale as Locale, path: "/car-rental", title: c.hero.title, description: c.hero.text, image: c.hero.image });
}

/** Opens the booking form on the matching rental type. */
function planRental(slug: string) {
  return /month/i.test(slug) ? "monthly" : /week/i.test(slug) ? "weekly" : /hour/i.test(slug) ? "hourly" : "daily";
}

export default async function CarRentalPage({ params }: Props) {
  const { locale: l } = await params;
  setRequestLocale(l);
  const locale = l as Locale;
  const [c, settings, categories, plans, t, nav] = await Promise.all([
    getPageContent("car-rental", locale),
    getSiteSettings(),
    getCategories(locale, { listedOnly: true }),
    getPackages(locale, "rental-plans"),
    getTranslations("common"),
    getTranslations("nav"),
  ]);
  const tel = telLink(settings.PHONE);

  return (
    <>
      <JsonLd data={breadcrumbSchema([{ name: nav("home"), path: "/" }, { name: nav("carRental"), path: "/car-rental" }])} />
      <PageHero image={mediaUrl(c.hero.image)} imageAlt={c.hero.title.replace(/\*/g, "")} eyebrow={c.hero.eyebrow} title={c.hero.title} text={c.hero.text}>
        <Chips items={c.hero.chips} className="mt-8" />
        <HeroButtons
          primary={{ href: "/booking", label: c.hero.primaryLabel }}
          secondary={tel ? { href: tel, label: `${c.hero.secondaryLabel} ${formatPhone(settings.PHONE)}`, icon: "phone" } : undefined}
        />
      </PageHero>

      <section className="section">
        <div className="container">
          <SectionHeading eyebrow={c.categories.eyebrow} title={c.categories.title} text={c.categories.text} />
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {categories.map((cat, i) => (
              <Link
                key={cat.slug}
                href={`/${cat.slug}`}
                className={cn("card-lux group flex flex-col", cat.featured && "border-gold/60 ring-1 ring-gold/30")}
              >
                <div className="relative aspect-[4/3] overflow-hidden">
                  <Image src={mediaUrl(cat.image)} alt={cat.name} fill priority={i < 2} sizes="(min-width:1024px) 25vw, (min-width:640px) 50vw, 92vw" className="object-cover transition-transform duration-700 group-hover:scale-105" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                  {cat.featured && (
                    <span className="absolute start-3 top-3 flex items-center gap-1 rounded-full bg-gradient-luxury px-3 py-1 text-xs font-bold text-ink">
                      <Sparkles className="h-3.5 w-3.5" /> {t("featured")}
                    </span>
                  )}
                  <span className="absolute bottom-3 start-3 rounded-full bg-black/50 px-3 py-1 text-xs font-semibold text-white backdrop-blur-sm">
                    {cat.vehicleCount} {t("vehicles")}
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <h3 className="font-display text-2xl font-semibold">{cat.name}</h3>
                  <p className="mt-2 text-sm text-muted-foreground">{cat.cardDescription}</p>
                  <div className="mt-auto flex items-center justify-between border-t border-border pt-4" style={{ marginTop: "1.25rem" }}>
                    <p className="text-sm text-muted-foreground">
                      {t("from")} <span className="font-display text-xl font-bold text-gold">AED {money(cat.fromPrice)}</span>
                      {t("perDay")}
                    </p>
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gold/15 text-gold-dark transition group-hover:bg-gold group-hover:text-ink">
                      <ArrowRight className="h-4 w-4 rtl:rotate-180" />
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section bg-secondary/60">
        <div className="container">
          <SectionHeading eyebrow={c.plans.eyebrow} title={c.plans.title} text={c.plans.text} />
          <div className="mx-auto grid max-w-6xl gap-6 md:grid-cols-3">
            {plans.map((p) => (
              <article
                key={p.slug}
                className={cn(
                  "relative flex flex-col rounded-3xl border p-7 transition-all duration-500 hover:-translate-y-1",
                  p.featured ? "border-gold bg-primary text-white shadow-luxury md:-translate-y-3" : "border-border bg-card shadow-card",
                )}
              >
                {(p.featured || p.badge) && (
                  <span className="absolute -top-3 start-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-gradient-luxury px-4 py-1 text-xs font-bold text-ink rtl:translate-x-1/2">
                    {p.badge || t("featured")}
                  </span>
                )}
                <h3 className="font-display text-2xl font-semibold">{p.title}</h3>
                <p className={cn("mt-1 text-sm", p.featured ? "text-white/70" : "text-muted-foreground")}>{p.description}</p>
                <p className="mt-5 font-display text-3xl font-bold text-gold">{p.priceLabel || `AED ${money(p.price)}`}</p>
                <p className={cn("text-sm", p.featured ? "text-white/60" : "text-muted-foreground")}>{p.duration}</p>
                <ul className="mt-6 space-y-3 text-sm">
                  {p.inclusions.map((f) => (
                    <li key={f} className="flex items-center gap-2.5">
                      <Check className="h-4 w-4 shrink-0 text-gold" /> {f}
                    </li>
                  ))}
                </ul>
                <Link href={`${bookingHref("car")}&rental=${planRental(p.slug)}`} className={cn("mt-8 w-full py-3", p.featured ? "btn-gold" : "btn-dark")}>
                  {c.plans.buttonLabel}
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <SectionHeading title={c.why.title} />
          <FeatureGrid items={c.why.items} variant="plain" />
        </div>
      </section>

      <PageFaqs path="/car-rental" locale={locale} />
      <CtaBand title={c.cta.title} text={c.cta.text} image="/media/lambo-blue-palms.jpg">
        <HeroButtons primary={{ href: "/booking", label: c.cta.buttonLabel }} />
      </CtaBand>
    </>
  );
}
