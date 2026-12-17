import { NextResponse } from "next/server";
import { z } from "zod";
import { audit, withAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { LEAD_STATUSES } from "@/lib/placements";

type Ctx = { params: Promise<{ id: string }> };
const Body = z.object({ status: z.enum(LEAD_STATUSES).optional(), notes: z.string().max(5000).nullable().optional() });

export const PATCH = withAdmin<Ctx>(async (req, ctx, user) => {
  const { id } = await ctx.params;
  const body = Body.parse(await req.json());
  const row = await prisma.lead.update({ where: { id }, data: { ...(body.status ? { status: body.status } : {}), ...(body.notes !== undefined ? { notes: body.notes } : {}) } });
  await audit(user, body.status ? "status" : "update", "lead", id, `${row.name}${body.status ? ` → ${body.status}` : " notes"}`);
  return NextResponse.json({ data: row });
});

export const DELETE = withAdmin<Ctx>(async (_req, ctx, user) => {
  const { id } = await ctx.params;
  const row = await prisma.lead.delete({ where: { id } });
  await audit(user, "delete", "lead", id, row.name);
  return NextResponse.json({ data: { id } });
});
