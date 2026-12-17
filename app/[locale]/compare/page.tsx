import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Locale } from "@/lib/i18n-content";
import { getVehicles } from "@/lib/queries/catalog";
import { buildMetadata } from "@/lib/seo";
import { breadcrumbSchema } from "@/lib/schema";
import { mediaUrl } from "@/lib/url";
import { JsonLd } from "@/components/site/JsonLd";
import { CompareClient } from "@/components/site/CompareClient";

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<{ ids?: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "compare" });
  return buildMetadata({ locale: locale as Locale, path: "/compare", title: t("title"), description: t("text") });
}

export default async function ComparePage({ params, searchParams }: Props) {
  const { locale: l } = await params;
  setRequestLocale(l);
  const locale = l as Locale;
  const { ids } = await searchParams;
  const [vehicles, t, nav] = await Promise.all([getVehicles(locale), getTranslations("compare"), getTranslations("nav")]);
  const cars = vehicles.filter((v) => !(v.price30Min || v.price60Min));

  return (
    <>
      <JsonLd data={breadcrumbSchema([{ name: nav("home"), path: "/" }, { name: t("title"), path: "/compare" }])} />
      <section className="bg-primary pb-14 pt-14 text-white md:pt-20">
        <div className="container text-center">
          <h1 className="font-display text-4xl font-bold md:text-6xl">{t("title")}</h1>
          <p className="mx-auto mt-4 max-w-2xl text-white/70">{t("text")}</p>
        </div>
      </section>
      <section className="-mt-8 pb-16 md:pb-24">
        <div className="container">
          <CompareClient
            initial={(ids || "").split(",").filter(Boolean)}
            cars={cars.map((v) => ({
              slug: v.slug,
              name: v.name,
              typeLabel: v.typeLabel,
              image: v.images[0] ? mediaUrl(v.images[0]) : null,
              pricePerDay: v.pricePerDay,
              pricePerHour: v.pricePerHour,
              horsepower: v.horsepower,
              topSpeed: v.topSpeed,
              acceleration: v.acceleration,
              engine: v.engine,
              seats: v.seats,
              bags: v.bags,
              transmission: v.transmission,
              fuelType: v.fuelType,
              year: v.year,
              features: v.features,
            }))}
          />
        </div>
      </section>
    </>
  );
}
