import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { arBlock, hasValue, type Locale } from "@/lib/i18n-content";
import { getAllPageSlugs, getPage } from "@/lib/queries/catalog";
import { buildMetadata, plainText } from "@/lib/seo";
import { breadcrumbSchema } from "@/lib/schema";
import { JsonLd } from "@/components/site/JsonLd";
import { articleHtml } from "@/lib/sanitize";
import { Breadcrumbs } from "@/components/site/blocks";

type Props = { params: Promise<{ locale: string; slug: string }> };

export async function generateStaticParams() {
  return (await getAllPageSlugs()).map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props) {
  const { locale, slug } = await params;
  const p = await getPage(slug, locale as Locale);
  if (!p) return {};
  return buildMetadata({ locale: locale as Locale, path: `/${p.slug}`, title: p.seoTitle || p.title, description: p.seoDescription || plainText(p.content, 155) });
}

/** Simple CMS pages such as Terms and Privacy. */
export default async function CmsPage({ params }: Props) {
  const { locale: l, slug } = await params;
  setRequestLocale(l);
  const locale = l as Locale;
  const page = await getPage(slug, locale);
  if (!page) notFound();
  const nav = await getTranslations("nav");
  const englishBody = locale === "ar" && !hasValue(arBlock(page).content);
  const updated = new Intl.DateTimeFormat(locale === "ar" ? "ar-AE" : "en-GB", { day: "numeric", month: "long", year: "numeric" }).format(page.updatedAt);

  return (
    <>
      <JsonLd data={breadcrumbSchema([{ name: nav("home"), path: "/" }, { name: page.title, path: `/${page.slug}` }])} />
      <header className="bg-primary pb-12 pt-10 text-white md:pb-16 md:pt-14">
        <div className="container max-w-3xl">
          <Breadcrumbs dark items={[{ name: nav("home"), href: "/" }, { name: page.title }]} />
          <h1 className="mt-6 font-display text-4xl font-bold md:text-5xl">{page.title}</h1>
          <p className="mt-3 text-sm text-white/60">
            <time dateTime={page.updatedAt.toISOString()}>{updated}</time>
          </p>
        </div>
      </header>
      <div className="container max-w-3xl py-12 md:py-16">
        <div className="prose-lux" lang={englishBody ? "en" : undefined} dir={englishBody ? "ltr" : undefined} dangerouslySetInnerHTML={{ __html: articleHtml(page.content) }} />
      </div>
    </>
  );
}
