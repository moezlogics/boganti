/**
 * Seeds the database with the real content of boganti.com.
 *
 *   npm run db:seed              fills only what is missing (safe on a live site)
 *   SEED_FORCE=1 npm run db:seed overwrites content with these defaults
 *
 * The first admin comes from SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD. If no
 * password is given, a random one is generated and written to
 * .admin-credentials.local (git-ignored); it is never printed.
 */
import { PrismaClient, Prisma } from "@prisma/client";
import bcrypt from "bcryptjs";
import { randomBytes } from "node:crypto";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { SETTING_DEFAULTS } from "../lib/settings";
import { PAGE_DEFAULTS } from "../lib/content/pages";
import { CATEGORIES, VEHICLES, TRANSFERS, TESTIMONIALS } from "./seed/fleet";
import { PACKAGES } from "./seed/packages";
import { CONTENT_AR } from "./seed/content-ar";
import { POSTS } from "./seed/blog";
import { LEGAL_PAGES, PAGE_META } from "./seed/pages";

const prisma = new PrismaClient();
const FORCE = process.env.SEED_FORCE === "1";

const ar = (block: Record<string, unknown>) => ({ ar: block }) as Prisma.InputJsonValue;
const json = (v: unknown) => v as Prisma.InputJsonValue;

async function upsert<T>(label: string, rows: T[], fn: (row: T, index: number) => Promise<unknown>) {
  let i = 0;
  for (const row of rows) await fn(row, i++);
  console.log(`  ${label}: ${rows.length}`);
}

async function main() {
  console.log(FORCE ? "Seeding (overwrite)..." : "Seeding (missing rows only)...");

  await upsert("settings", Object.entries(SETTING_DEFAULTS), ([key, value]) =>
    prisma.setting.upsert({ where: { key }, create: { key, value }, update: FORCE ? { value } : {} }),
  );

  await upsert("page documents", Object.entries(PAGE_DEFAULTS), ([key, data]) =>
    prisma.pageContent.upsert({
      where: { key },
      create: { key, data: json(data), dataAr: json(CONTENT_AR[key] ?? {}) },
      update: FORCE ? { data: json(data), dataAr: json(CONTENT_AR[key] ?? {}) } : {},
    }),
  );

  await upsert("page titles", PAGE_META, (m) => {
    const data = { title: m.title, description: m.description, keywords: m.keywords ?? "", ogImage: m.ogImage ?? null, translations: ar(m.ar) };
    return prisma.pageMeta.upsert({ where: { path: m.path }, create: { path: m.path, ...data }, update: FORCE ? data : {} });
  });

  await upsert("categories", CATEGORIES, (c, i) => {
    const data = {
      name: c.name,
      homeDescription: c.homeDescription,
      cardDescription: c.cardDescription,
      image: c.image,
      brands: c.brands,
      vehicleCount: c.vehicleCount,
      fromPrice: c.fromPrice,
      featured: !!c.featured,
      heroVehicleSlug: c.heroVehicleSlug ?? null,
      listed: c.listed ?? true,
      sortOrder: i,
      translations: ar(c.ar),
    };
    return prisma.vehicleCategory.upsert({ where: { slug: c.slug }, create: { slug: c.slug, ...data }, update: FORCE ? data : {} });
  });

  await upsert("vehicles", VEHICLES, (v, i) => {
    const { slug, categories, ar: arBlock, ...rest } = v;
    const data = {
      ...rest,
      highlights: rest.highlights ?? [],
      showOnHome: !!rest.showOnHome,
      featured: !!rest.featured,
      sortOrder: i,
      translations: ar(arBlock),
    };
    const connect = categories.map((s) => ({ slug: s }));
    return prisma.vehicle.upsert({
      where: { slug },
      create: { slug, ...data, categories: { connect } },
      update: FORCE ? { ...data, categories: { set: connect } } : {},
    });
  });

  await upsert("packages", PACKAGES, (p, i) => {
    const { slug, ar: arBlock, ...rest } = p;
    const data = {
      ...rest,
      highlights: rest.highlights ?? [],
      inclusions: rest.inclusions ?? [],
      itinerary: rest.itinerary ?? [],
      featured: !!rest.featured,
      sortOrder: i,
      translations: ar(arBlock),
    };
    return prisma.package.upsert({ where: { slug }, create: { slug, ...data }, update: FORCE ? data : {} });
  });

  await upsert("transfer classes", TRANSFERS, (t, i) => {
    const { slug, ar: arBlock, ...rest } = t;
    const data = { ...rest, sortOrder: i, translations: ar(arBlock) };
    return prisma.transferClass.upsert({ where: { slug }, create: { slug, ...data }, update: FORCE ? data : {} });
  });

  // Reviews have no natural key: add them only to an empty table (or on force).
  const reviewCount = await prisma.testimonial.count();
  if (reviewCount === 0 || FORCE) {
    if (FORCE) await prisma.testimonial.deleteMany();
    await upsert("reviews", TESTIMONIALS, (t, i) => {
      const { ar: arBlock, ...rest } = t;
      return prisma.testimonial.create({ data: { ...rest, rating: 5, sortOrder: i, translations: ar(arBlock) } });
    });
  } else {
    console.log(`  reviews: kept ${reviewCount} existing`);
  }

  await upsert("blog posts", POSTS, (p) => {
    const { slug, ar: arBlock, publishedAt, content, ...rest } = p;
    const data = { ...rest, content: content.trim(), featured: !!rest.featured, publishedAt: new Date(publishedAt), translations: ar(arBlock) };
    return prisma.blogPost.upsert({ where: { slug }, create: { slug, ...data }, update: FORCE ? data : {} });
  });

  await upsert("pages", LEGAL_PAGES, (p) => {
    const { slug, ar: arBlock, content, ...rest } = p;
    const data = { ...rest, content: content.trim(), translations: ar({ ...arBlock, content: arBlock.content.trim() }) };
    return prisma.page.upsert({ where: { slug }, create: { slug, ...data }, update: FORCE ? data : {} });
  });

  await seedAdmin();
  console.log("Done.");
}

async function seedAdmin() {
  const existing = await prisma.user.count();
  if (existing > 0) {
    console.log(`  admin users: kept ${existing} existing`);
    return;
  }
  const email = (process.env.SEED_ADMIN_EMAIL || "admin@boganti.com").trim().toLowerCase();
  let password = process.env.SEED_ADMIN_PASSWORD;
  let generated = false;
  if (!password) {
    password = randomBytes(12).toString("base64url");
    generated = true;
  }
  await prisma.user.create({
    data: { email, name: "Boganti Admin", passwordHash: await bcrypt.hash(password, 12), role: "SUPER_ADMIN" },
  });
  if (generated) {
    const file = join(process.cwd(), ".admin-credentials.local");
    writeFileSync(file, `Admin login for /admin\nEmail: ${email}\nPassword: ${password}\n\nChange the password after signing in, then delete this file.\n`, {
      mode: 0o600,
    });
    console.log(`  admin user: ${email} (password written to .admin-credentials.local)`);
  } else {
    console.log(`  admin user: ${email}`);
  }
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
