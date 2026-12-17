import "server-only";
import { unstable_cache } from "next/cache";
import type { BlogPost, Faq, Package, Page, Testimonial, TransferClass, Vehicle, VehicleCategory } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { TAGS } from "@/lib/cache";
import { localize, tr, type Locale } from "@/lib/i18n-content";
import { TRANSLATABLE } from "@/lib/translatable";

const ORDER = [{ sortOrder: "asc" as const }, { createdAt: "asc" as const }];

async function safe<T>(fn: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    console.error(err);
    return fallback;
  }
}

const DATE_KEYS = ["createdAt", "updatedAt", "publishedAt"] as const;

/** unstable_cache stores JSON, so Date columns come back as strings. */
function revive<T>(rows: T[]): T[] {
  return rows.map((row) => {
    const out = { ...row } as Record<string, unknown>;
    for (const k of DATE_KEYS) if (typeof out[k] === "string") out[k] = new Date(out[k] as string);
    return out as T;
  });
}

function cached<T>(fn: () => Promise<T[]>, key: string, tag: string, revalidate = 3600) {
  const c = unstable_cache(fn, [key], { tags: [tag], revalidate });
  return async () => revive(await c());
}

export type VehicleWithCategories = Vehicle & { categories: Pick<VehicleCategory, "slug" | "name" | "translations">[] };

const allVehicles = cached(
  () =>
    safe(
      () =>
        prisma.vehicle.findMany({
          where: { isPublished: true },
          orderBy: ORDER,
          include: { categories: { select: { slug: true, name: true, translations: true } } },
        }),
      [] as VehicleWithCategories[],
    ),
  "vehicles-v2",
  TAGS.vehicles,
  3600,
);

export async function getVehicles(locale: Locale, filter?: { category?: string; home?: boolean; buggies?: boolean }) {
  let rows = await allVehicles();
  if (filter?.category) rows = rows.filter((v) => v.categories.some((c) => c.slug === filter.category));
  if (filter?.home) rows = rows.filter((v) => v.showOnHome);
  if (filter?.buggies) rows = rows.filter((v) => v.price30Min || v.price60Min);
  return rows.map((v) => localizeVehicle(v, locale));
}

/** Vehicle texts plus its category names in the visitor's language. */
function localizeVehicle(v: VehicleWithCategories, locale: Locale): VehicleWithCategories {
  const out = localize(v, TRANSLATABLE.vehicle, locale);
  return { ...out, categories: v.categories.map((c) => ({ ...c, name: tr(c, "name", locale) })) };
}

export async function getVehicle(slug: string, locale: Locale) {
  const v = (await allVehicles()).find((x) => x.slug === slug);
  return v ? localizeVehicle(v, locale) : null;
}

const allCategories = cached(() => safe(() => prisma.vehicleCategory.findMany({ where: { isPublished: true }, orderBy: ORDER }), [] as VehicleCategory[]), "categories-v1", TAGS.categories, 3600);

export async function getCategories(locale: Locale, opts: { listedOnly?: boolean } = {}) {
  let rows = await allCategories();
  if (opts.listedOnly) rows = rows.filter((c) => c.listed);
  return rows.map((c) => localize(c, TRANSLATABLE.category, locale));
}

export async function getCategory(slug: string, locale: Locale) {
  const c = (await allCategories()).find((x) => x.slug === slug);
  return c ? localize(c, TRANSLATABLE.category, locale) : null;
}

const allPackages = cached(() => safe(() => prisma.package.findMany({ where: { isPublished: true }, orderBy: ORDER }), [] as Package[]), "packages-v1", TAGS.packages, 3600);

export async function getPackages(locale: Locale, placement?: string) {
  let rows = await allPackages();
  if (placement) rows = rows.filter((p) => p.placements.includes(placement));
  return rows.map((p) => localize(p, TRANSLATABLE.package, locale));
}

export async function getPackageBySlug(slug: string, locale: Locale) {
  const p = (await allPackages()).find((x) => x.slug === slug);
  return p ? localize(p, TRANSLATABLE.package, locale) : null;
}

const allTransfers = cached(() => safe(() => prisma.transferClass.findMany({ where: { isPublished: true }, orderBy: ORDER }), [] as TransferClass[]), "transfers-v1", TAGS.transfers, 3600);

export async function getTransfers(locale: Locale) {
  return (await allTransfers()).map((t) => localize(t, TRANSLATABLE.transfer, locale));
}

const allTestimonials = cached(() => safe(() => prisma.testimonial.findMany({ where: { isPublished: true }, orderBy: ORDER }), [] as Testimonial[]), "testimonials-v1", TAGS.testimonials, 3600);

export async function getTestimonials(locale: Locale, placement: string) {
  return (await allTestimonials())
    .filter((t) => t.placements.includes(placement))
    .map((t) => localize(t, TRANSLATABLE.testimonial, locale));
}

const allPosts = cached(
  () =>
    safe(
      () => prisma.blogPost.findMany({ where: { isPublished: true, publishedAt: { lte: new Date() } }, orderBy: { publishedAt: "desc" } }),
      [] as BlogPost[],
    ),
  "blog-v1",
  TAGS.blog,
  600,
);

export async function getPosts(locale: Locale, limit?: number) {
  const rows = await allPosts();
  // Featured post first, then newest.
  const sorted = [...rows.filter((p) => p.featured), ...rows.filter((p) => !p.featured)];
  return (limit ? sorted.slice(0, limit) : sorted).map((p) => localize(p, TRANSLATABLE.blog, locale));
}

export async function getPost(slug: string, locale: Locale) {
  const p = (await allPosts()).find((x) => x.slug === slug);
  return p ? localize(p, TRANSLATABLE.blog, locale) : null;
}

const allPages = cached(() => safe(() => prisma.page.findMany({ where: { isPublished: true }, orderBy: { title: "asc" } }), [] as Page[]), "pages-v1", TAGS.pages, 3600);

export async function getFooterPages(locale: Locale) {
  return (await allPages()).filter((p) => p.showInFooter).map((p) => localize(p, TRANSLATABLE.page, locale));
}

export async function getPage(slug: string, locale: Locale) {
  const p = (await allPages()).find((x) => x.slug === slug);
  return p ? localize(p, TRANSLATABLE.page, locale) : null;
}

export async function getAllPageSlugs() {
  return (await allPages()).map((p) => ({ slug: p.slug, updatedAt: p.updatedAt }));
}

const allFaqs = cached(() => safe(() => prisma.faq.findMany({ where: { isPublished: true }, orderBy: ORDER }), [] as Faq[]), "faqs-v1", TAGS.faqs, 3600);

export async function getFaqs(locale: Locale, path: string) {
  return (await allFaqs()).filter((f) => f.placements.includes(path)).map((f) => localize(f, TRANSLATABLE.faq, locale));
}

export async function getAllVehicleSlugs() {
  return (await allVehicles()).map((v) => ({ slug: v.slug, updatedAt: v.updatedAt }));
}

export async function getAllPostSlugs() {
  return (await allPosts()).map((p) => ({ slug: p.slug, updatedAt: p.updatedAt }));
}
