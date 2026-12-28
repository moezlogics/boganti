import { NextResponse } from "next/server";
import { z } from "zod";
import { audit, withAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { invalidate, TAGS } from "@/lib/cache";
import { cleanMediaPath } from "@/lib/media-path";
import { mergeTranslations } from "@/lib/i18n-content";

export const GET = withAdmin(async () => {
  const rows = await prisma.pageMeta.findMany({ orderBy: { path: "asc" } });
  return NextResponse.json({ data: rows });
});

const Body = z.object({
  path: z.string().trim().regex(/^\/[a-z0-9\-/]*$/i, "must be a path like /luxury-cars").max(200),
  title: z.string().trim().max(120),
  description: z.string().trim().max(320),
  keywords: z.string().trim().max(400).default(""),
  ogImage: z.string().trim().max(500).nullish(),
  noindex: z.boolean().default(false),
  ar: z.object({ title: z.string().max(120).optional(), description: z.string().max(320).optional(), keywords: z.string().max(400).optional() }).optional(),
});

/** PUT — create or update the title/description of one path. */
export const PUT = withAdmin(async (req, _ctx, user) => {
  const b = Body.parse(await req.json());
  const existing = await prisma.pageMeta.findUnique({ where: { path: b.path } });
  const translations = mergeTranslations(existing?.translations, b.ar) as object;
  const data = { title: b.title, description: b.description, keywords: b.keywords, ogImage: cleanMediaPath(b.ogImage || "") || null, noindex: b.noindex, translations };
  const row = await prisma.pageMeta.upsert({ where: { path: b.path }, update: data, create: { path: b.path, ...data } });
  invalidate(TAGS.meta);
  await audit(user, "update", "page title", b.path, b.title);
  return NextResponse.json({ data: row });
});

export const DELETE = withAdmin(async (req, _ctx, user) => {
  const path = new URL(req.url).searchParams.get("path") || "";
  await prisma.pageMeta.delete({ where: { path } });
  invalidate(TAGS.meta);
  await audit(user, "delete", "page title", path);
  return NextResponse.json({ data: { path } });
});
