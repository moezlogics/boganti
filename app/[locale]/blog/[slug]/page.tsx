import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowLeft, Calendar, Clock, User } from "lucide-react";
import { arBlock, hasValue, type Locale } from "@/lib/i18n-content";
import { getPageContent, getSiteSettings } from "@/lib/queries/site";
import { getAllPostSlugs, getPost, getPosts } from "@/lib/queries/catalog";
import { buildMetadata, plainText } from "@/lib/seo";
import { articleSchema, breadcrumbSchema } from "@/lib/schema";
import { absoluteUrl, mediaUrl } from "@/lib/url";
import { JsonLd } from "@/components/site/JsonLd";
import { SocialIcon } from "@/components/site/SocialIcon";
import { Breadcrumbs, CtaBand, HeroButtons } from "@/components/site/blocks";
import { articleHtml } from "@/lib/sanitize";
import { PostCard } from "@/components/site/cards";

type Props = { params: Promise<{ locale: string; slug: string }> };

export async function generateStaticParams() {
  return (await getAllPostSlugs()).map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props) {
  const { locale, slug } = await params;
  const p = await getPost(slug, locale as Locale);
  if (!p) return {};
  return buildMetadata({
    locale: locale as Locale,
    path: `/blog/${p.slug}`,
    title: p.seoTitle || p.title,
    description: p.seoDescription || p.excerpt || plainText(p.content, 155),
    image: p.coverImage,
    type: "article",
    publishedTime: p.publishedAt.toISOString(),
    modifiedTime: p.updatedAt.toISOString(),
  });
}

export default async function PostPage({ params }: Props) {
  const { locale: l, slug } = await params;
  setRequestLocale(l);
  const locale = l as Locale;
  const post = await getPost(slug, locale);
  if (!post) notFound();
  const [settings, all, c, t, tc, nav] = await Promise.all([
    getSiteSettings(),
    getPosts(locale),
    getPageContent("blog", locale),
    getTranslations("blog"),
    getTranslations("common"),
    getTranslations("nav"),
  ]);
  const related = all.filter((p) => p.slug !== post.slug).slice(0, 3);
  const date = new Intl.DateTimeFormat(locale === "ar" ? "ar-AE" : "en-GB", { day: "numeric", month: "long", year: "numeric" }).format(post.publishedAt);
  // Arabic visitors see the English body until a translation is added in the admin.
  const englishBody = locale === "ar" && !hasValue(arBlock(post).content);
  const share = `https://wa.me/?text=${encodeURIComponent(`${post.title} ${absoluteUrl(`/blog/${post.slug}`)}`)}`;

  return (
    <>
      <JsonLd
        data={[
          articleSchema(post, settings),
          breadcrumbSchema([
            { name: nav("home"), path: "/" },
            { name: nav("blog"), path: "/blog" },
            { name: post.title, path: `/blog/${post.slug}` },
          ]),
        ]}
      />
      <article>
        <header className="bg-primary pb-10 pt-8 text-white md:pb-14 md:pt-12">
          <div className="container max-w-4xl">
            <Breadcrumbs dark items={[{ name: nav("home"), href: "/" }, { name: nav("blog"), href: "/blog" }, { name: post.title }]} />
            {post.category && <span className="mt-6 inline-block rounded-full bg-gold px-3 py-1 text-xs font-semibold text-ink">{post.category}</span>}
            <h1 className="mt-4 font-display text-3xl font-bold leading-tight md:text-5xl">{post.title}</h1>
            {post.excerpt && <p className="mt-4 text-lg text-white/75">{post.excerpt}</p>}
            <p className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-white/60">
              {post.author && (
                <span className="flex items-center gap-1.5">
                  <User className="h-4 w-4 text-gold" /> {t("by", { author: post.author })}
                </span>
              )}
              <span className="flex items-center gap-1.5">
                <Calendar className="h-4 w-4 text-gold" />
                <time dateTime={post.publishedAt.toISOString()}>{date}</time>
              </span>
              <span className="flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-gold" /> {tc("minRead", { n: post.readMinutes })}
              </span>
            </p>
          </div>
        </header>
        {post.coverImage && (
          <div className="container -mt-1 max-w-5xl pt-8">
            <div className="relative aspect-[16/8] overflow-hidden rounded-3xl shadow-elegant">
              <Image src={mediaUrl(post.coverImage)} alt={post.title} fill priority sizes="(min-width:1024px) 1000px, 100vw" className="object-cover" />
            </div>
          </div>
        )}
        <div className="container max-w-3xl py-10 md:py-14">
          <div className="prose-lux" lang={englishBody ? "en" : undefined} dir={englishBody ? "ltr" : undefined} dangerouslySetInnerHTML={{ __html: articleHtml(post.content) }} />
          <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-6">
            <Link href="/blog" className="inline-flex items-center gap-2 py-2 text-sm font-medium text-muted-foreground hover:text-gold-dark">
              <ArrowLeft className="h-4 w-4 rtl:rotate-180" /> {t("backToBlog")}
            </Link>
            <a href={share} target="_blank" rel="noopener noreferrer" className="btn-whatsapp px-5 py-2.5 text-sm">
              <SocialIcon network="WhatsApp" className="h-4 w-4" /> {t("share")}
            </a>
          </div>
        </div>
      </article>

      {related.length > 0 && (
        <section className="section bg-secondary/60">
          <div className="container">
            <h2 className="mb-8 font-display text-3xl font-bold">{t("related")}</h2>
            <div className="grid gap-6 md:grid-cols-3">
              {related.map((p) => (
                <PostCard key={p.slug} p={p} locale={locale} />
              ))}
            </div>
          </div>
        </section>
      )}
      <CtaBand title={c.ctaTitle} text={c.ctaText} image="/media/desert-safari-hero.jpg">
        <HeroButtons primary={{ href: "/booking", label: c.ctaLabel }} />
      </CtaBand>
    </>
  );
}
