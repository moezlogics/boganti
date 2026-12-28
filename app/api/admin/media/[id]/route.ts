import { NextResponse } from "next/server";
import { z } from "zod";
import { audit, withAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { deleteUpload } from "@/lib/upload";
import { mediaUsage } from "@/lib/admin/media-usage";

type Ctx = { params: Promise<{ id: string }> };

export const PATCH = withAdmin<Ctx>(async (req, ctx) => {
  const { id } = await ctx.params;
  const { alt } = z.object({ alt: z.string().max(200) }).parse(await req.json());
  const row = await prisma.media.update({ where: { id }, data: { alt } });
  return NextResponse.json({ data: row });
});

/** A file that is still used is only deleted with ?force=1; otherwise the answer (409) lists where it is used. */
export const DELETE = withAdmin<Ctx>(async (req, ctx, user) => {
  const { id } = await ctx.params;
  if (new URL(req.url).searchParams.get("force") !== "1") {
    const file = await prisma.media.findUnique({ where: { id }, select: { url: true } });
    const usedIn = file ? (await mediaUsage()).get(file.url) : undefined;
    if (usedIn?.length) return NextResponse.json({ error: `This file is still used in ${usedIn.slice(0, 3).join(", ")}${usedIn.length > 3 ? ` and ${usedIn.length - 3} more` : ""}.`, usedIn }, { status: 409 });
  }
  const row = await prisma.media.delete({ where: { id } });
  await deleteUpload(row.url);
  await audit(user, "delete", "media", id, row.name);
  return NextResponse.json({ data: { id } });
});
