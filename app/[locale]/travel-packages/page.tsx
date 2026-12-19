import { getTranslations, setRequestLocale } from "next-intl/server";
import { ChevronDown } from "lucide-react";
import type { Locale } from "@/lib/i18n-content";
import { getPageContent, getSiteSettings } from "@/lib/queries/site";
import { listingLinks } from "@/lib/listing-contact";
import { getPackages } from "@/lib/queries/catalog";
import { buildMetadata } from "@/lib/seo";
import { breadcrumbSchema, packageSchema } from "@/lib/schema";
import { mediaUrl } from "@/lib/url";
import { SectionHeading } from "@/components/site/SectionHeading";
import { JsonLd } from "@/components/site/JsonLd";
import { CtaBand, FeatureGrid, HeroButtons, PageHero, Stats } from "@/components/site/blocks";
import { PackageFilter } from "@/components/site/PackageFilter";
import { PageFaqs } from "@/components/site/PageFaqs";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  const c = await getPageContent("travel-packages", locale as Locale);
  return buildMetadata({ locale: locale as Locale, path: "/travel-packages", title: `${c.hero.title} ${c.hero.titleAccent}`, description: c.hero.text, image: c.hero.image });
}

export default async function TravelPackagesPage({ params }: Props) {
  const { locale: l } = await params;
  setRequestLocale(l);
  const locale = l as Locale;
  const [c, packages, nav, settings] = await Promise.all([getPageContent("travel-packages", locale), getPackages(locale, "travel-packages"), getTranslations("nav"), getSiteSettings()]);
  const links = listingLinks(settings);

  return (
    <>
      <JsonLd
        data={[breadcrumbSchema([{ name: nav("home"), path: "/" }, { name: nav("travelPackages"), path: "/travel-packages" }]), ...packages.map((p) => packageSchema(p, "/travel-packages"))]}
      />
      <PageHero image={mediaUrl(c.hero.image)} imageAlt={packages[0]?.title} eyebrow={c.hero.eyebrow} title={c.hero.title} titleAccent={c.hero.titleAccent} text={c.hero.text}>
        <Stats items={c.hero.stats} className="mt-10" />
        <a href="#packages" className="mt-10 inline-flex flex-col items-center gap-1 text-sm text-white/70 hover:text-gold">
          {c.hero.scrollLabel}
          <ChevronDown className="h-5 w-5 animate-bounce" />
        </a>
      </PageHero>

      <section id="packages" className="section scroll-mt-[var(--header-h)] !overflow-visible">
        <div className="container">
          <PackageFilter
            filters={c.filters}
            labels={{ featured: c.featuredLabel, more: c.moreLabel, book: c.bookLabel, save: c.saveLabel }}
            packages={packages.map((p) => ({
              slug: p.slug,
              title: p.title,
              tagline: p.tagline,
              badge: p.badge,
              filterTag: p.filterTag,
              rating: p.rating,
              reviewCount: p.reviewCount,
              duration: p.duration,
              timeWindow: p.timeWindow,
              groupSize: p.groupSize,
              price: p.price,
              oldPrice: p.oldPrice,
              image: p.image ? mediaUrl(p.image) : null,
              inclusions: p.inclusions,
              highlights: p.highlights,
              featured: p.featured,
              whatsapp: links.pkg(p),
            }))}
          />
        </div>
      </section>

      <section className="section bg-secondary/60">
        <div className="container">
          <SectionHeading title={c.why.title} text={c.why.text} />
          <FeatureGrid items={c.why.items} variant="plain" />
        </div>
      </section>

      <PageFaqs path="/travel-packages" locale={locale} />
      <CtaBand title={c.cta.title} text={c.cta.text} image="/media/desert-camp.jpg">
        <HeroButtons primary={{ href: "/booking?type=package", label: c.cta.buttonLabel }} />
      </CtaBand>
    </>
  );
}
