import { NextResponse } from "next/server";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { audit, withAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { invalidate, TAGS } from "@/lib/cache";
import { withDefaults } from "@/lib/i18n-content";
import { cleanMediaDeep } from "@/lib/media-path";
import { PAGE_DEFAULTS, PAGE_LIST, type PageKey } from "@/lib/content/pages";

type Ctx = { params: Promise<{ key: string }> };

function pageKey(key: string): PageKey | null {
  return key in PAGE_DEFAULTS ? (key as PageKey) : null;
}

/** GET — English (stored over defaults) and Arabic for one page document. */
export const GET = withAdmin<Ctx>(async (_req, ctx) => {
  const key = pageKey((await ctx.params).key);
  if (!key) return NextResponse.json({ error: "Unknown page" }, { status: 404 });
  const row = await prisma.pageContent.findUnique({ where: { key } });
  return NextResponse.json({
    data: {
      key,
      label: PAGE_LIST.find((p) => p.key === key)?.label ?? key,
      path: PAGE_LIST.find((p) => p.key === key)?.path ?? null,
      en: withDefaults(PAGE_DEFAULTS[key], row?.data),
      ar: row?.dataAr ?? {},
      defaults: PAGE_DEFAULTS[key],
      updatedAt: row?.updatedAt ?? null,
    },
  });
});

const Body = z.object({ en: z.record(z.unknown()), ar: z.record(z.unknown()).default({}) });

export const PUT = withAdmin<Ctx>(async (req, ctx, user) => {
  const key = pageKey((await ctx.params).key);
  if (!key) return NextResponse.json({ error: "Unknown page" }, { status: 404 });
  const body = Body.parse(await req.json());
  if (JSON.stringify(body).length > 1_500_000) return NextResponse.json({ error: "Content is too large." }, { status: 413 });
  const data = cleanMediaDeep(body.en) as Prisma.InputJsonValue;
  const dataAr = body.ar as Prisma.InputJsonValue;
  await prisma.pageContent.upsert({ where: { key }, update: { data, dataAr }, create: { key, data, dataAr } });
  invalidate(TAGS.content);
  await audit(user, "update", "page content", key, PAGE_LIST.find((p) => p.key === key)?.label);
  return NextResponse.json({ data: { ok: true } });
});
