import { NextResponse } from "next/server";
import { z } from "zod";
import { audit, withAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { deleteUpload } from "@/lib/upload";

type Ctx = { params: Promise<{ id: string }> };

export const PATCH = withAdmin<Ctx>(async (req, ctx) => {
  const { id } = await ctx.params;
  const { alt } = z.object({ alt: z.string().max(200) }).parse(await req.json());
  const row = await prisma.media.update({ where: { id }, data: { alt } });
  return NextResponse.json({ data: row });
});

export const DELETE = withAdmin<Ctx>(async (_req, ctx, user) => {
  const { id } = await ctx.params;
  const row = await prisma.media.delete({ where: { id } });
  await deleteUpload(row.url);
  await audit(user, "delete", "media", id, row.name);
  return NextResponse.json({ data: { id } });
});
