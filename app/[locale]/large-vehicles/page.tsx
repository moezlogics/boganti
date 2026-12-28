import { categoryPath } from "@/lib/category-path";
import Image from "next/image";
import Link from "next/link";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowRight, Truck } from "lucide-react";
import type { Locale } from "@/lib/i18n-content";
import { getPageContent, getSiteSettings } from "@/lib/queries/site";
import { getCategories, getVehicles } from "@/lib/queries/catalog";
import { buildMetadata } from "@/lib/seo";
import { breadcrumbSchema } from "@/lib/schema";
import { mediaUrl, photoUrl } from "@/lib/url";
import { money } from "@/lib/utils";
import { waLink } from "@/lib/whatsapp";
import { listingLinks } from "@/lib/listing-contact";
import { SectionHeading } from "@/components/site/SectionHeading";
import { JsonLd } from "@/components/site/JsonLd";
import { SocialIcon } from "@/components/site/SocialIcon";
import { Chips, PageHero, bookingHref, Rail } from "@/components/site/blocks";
import { VehicleCard } from "@/components/site/cards";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  const c = await getPageContent("large-vehicles", locale as Locale);
  return buildMetadata({ locale: locale as Locale, path: "/large-vehicles", title: c.hero.title, description: c.hero.text, image: c.hero.image });
}

export default async function LargeVehiclesPage({ params }: Props) {
  const { locale: l } = await params;
  setRequestLocale(l);
  const locale = l as Locale;
  const [c, settings, cars, categories, t, nav] = await Promise.all([
    getPageContent("large-vehicles", locale),
    getSiteSettings(),
    getVehicles(locale, { category: "large-vehicles" }),
    getCategories(locale, { listedOnly: true }),
    getTranslations("common"),
    getTranslations("nav"),
  ]);
  const wa = waLink(settings.WHATSAPP, settings.WHATSAPP_MESSAGE);
  const links = listingLinks(settings);
  const others = categories.filter((x) => x.slug !== "large-vehicles");

  return (
    <>
      <JsonLd
        data={breadcrumbSchema([
          { name: nav("home"), path: "/" },
          { name: nav("carRental"), path: "/car-rental" },
          { name: c.hero.title.replace(/\*/g, ""), path: "/large-vehicles" },
        ])}
      />
      <PageHero image={mediaUrl(c.hero.image)} eyebrow={c.hero.eyebrow} title={c.hero.title} text={c.hero.text} size="md">
        <Chips items={c.hero.chips} className="mt-8" />
      </PageHero>

      <section className="section">
        <div className="container">
          <SectionHeading eyebrow={c.fleet.eyebrow} title={c.fleet.title} text={c.fleet.text} />
          {cars.length > 0 ? (
            <div className="grid gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
              {cars.map((v) => (
                <VehicleCard key={v.slug} v={v} whatsapp={links.vehicle(v)} call={links.call} />
              ))}
            </div>
          ) : (
            <div className="mx-auto max-w-2xl rounded-3xl border border-dashed border-gold/40 bg-gold/5 p-10 text-center">
              <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gold/15 text-gold">
                <Truck className="h-8 w-8" />
              </span>
              <h2 className="mt-5 font-display text-3xl font-bold">{c.empty.title}</h2>
              <p className="mt-3 text-muted-foreground">{c.empty.text}</p>
              <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
                <Link href={bookingHref("car")} className="btn-gold px-7 py-3">
                  {c.empty.bookLabel}
                </Link>
                {wa ? (
                  <a href={wa} target="_blank" rel="noopener noreferrer" className="btn-whatsapp px-7 py-3">
                    <SocialIcon network="WhatsApp" className="h-5 w-5" /> {c.empty.contactLabel}
                  </a>
                ) : (
                  <a href="#contact" className="btn-dark px-7 py-3">
                    {c.empty.contactLabel}
                  </a>
                )}
              </div>
            </div>
          )}
        </div>
      </section>

      {others.length > 0 && (
        <section className="section bg-secondary/60">
          <div className="container">
            <h2 className="mb-10 text-center font-display text-3xl font-bold md:text-4xl">{c.otherTitle}</h2>
            <Rail className="md:grid-cols-3 md:gap-6">
              {others.map((cat) => (
                <Link key={cat.slug} href={categoryPath(cat.slug)} className="group relative isolate flex min-h-[260px] flex-col justify-end overflow-hidden rounded-3xl p-6 text-white">
                  <Image src={photoUrl(cat.image)} alt={cat.name} fill sizes="(min-width:768px) 33vw, 100vw" className="-z-20 object-cover transition-transform duration-700 group-hover:scale-105" />
                  <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/90 to-black/10" />
                  <h3 className="font-display text-2xl font-bold">{cat.name}</h3>
                  <p className="mt-1 text-sm text-white/75">{cat.cardDescription}</p>
                  <p className="mt-3 flex items-center justify-between text-sm">
                    <span>
                      {t("from")} <span className="font-display text-lg font-bold text-gold">AED {money(cat.fromPrice)}</span>
                      {t("perDay")}
                    </span>
                    <ArrowRight className="h-5 w-5 text-gold transition-transform group-hover:translate-x-1 rtl:rotate-180" />
                  </p>
                </Link>
              ))}
            </Rail>
          </div>
        </section>
      )}
    </>
  );
}
