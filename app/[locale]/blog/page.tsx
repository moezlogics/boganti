import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Locale } from "@/lib/i18n-content";
import { getPageContent } from "@/lib/queries/site";
import { getPosts } from "@/lib/queries/catalog";
import { buildMetadata } from "@/lib/seo";
import { breadcrumbSchema, itemListSchema } from "@/lib/schema";
import { JsonLd } from "@/components/site/JsonLd";
import { CtaBand, HeroButtons, PageHero } from "@/components/site/blocks";
import { PostCard } from "@/components/site/cards";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  const c = await getPageContent("blog", locale as Locale);
  return buildMetadata({ locale: locale as Locale, path: "/blog", title: c.hero.title, description: c.hero.text });
}

export default async function BlogPage({ params }: Props) {
  const { locale: l } = await params;
  setRequestLocale(l);
  const locale = l as Locale;
  const [c, posts, nav, t] = await Promise.all([getPageContent("blog", locale), getPosts(locale), getTranslations("nav"), getTranslations("blog")]);
  const [first, ...rest] = posts;

  return (
    <>
      <JsonLd data={[breadcrumbSchema([{ name: nav("home"), path: "/" }, { name: nav("blog"), path: "/blog" }]), itemListSchema(posts.map((p) => `/blog/${p.slug}`))]} />
      <PageHero image="/media/dubai-luxury-car.jpg" eyebrow={c.hero.eyebrow} title={c.hero.title} text={c.hero.text} size="md" />
      <section className="section">
        <div className="container">
          {posts.length === 0 ? (
            <p className="py-16 text-center text-muted-foreground">{t("empty")}</p>
          ) : (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {first && <PostCard p={first} locale={locale} featured priority />}
              {rest.map((p) => (
                <PostCard key={p.slug} p={p} locale={locale} />
              ))}
            </div>
          )}
        </div>
      </section>
      <CtaBand title={c.ctaTitle} text={c.ctaText} image="/media/lambo-blue-dubai.jpg">
        <HeroButtons primary={{ href: "/booking", label: c.ctaLabel }} />
      </CtaBand>
    </>
  );
}
