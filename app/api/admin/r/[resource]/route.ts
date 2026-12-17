import { NextResponse } from "next/server";
import { audit, withAdmin } from "@/lib/auth";
import { getResource } from "@/lib/admin/resources";
import { createItem, delegate, include, titleOf } from "@/lib/admin/crud";

type Ctx = { params: Promise<{ resource: string }> };

/** GET /api/admin/r/:resource — every row (lists are small). */
export const GET = withAdmin<Ctx>(async (_req, ctx) => {
  const def = getResource((await ctx.params).resource);
  if (!def) return NextResponse.json({ error: "Unknown content type" }, { status: 404 });
  const rows = await delegate(def).findMany({ orderBy: def.orderBy, include: include(def) });
  return NextResponse.json({ data: rows });
});

/** POST /api/admin/r/:resource — create. */
export const POST = withAdmin<Ctx>(async (req, ctx, user) => {
  const def = getResource((await ctx.params).resource);
  if (!def) return NextResponse.json({ error: "Unknown content type" }, { status: 404 });
  const row = await createItem(def, await req.json());
  await audit(user, "create", def.singular, row.id, titleOf(def, row));
  return NextResponse.json({ data: row }, { status: 201 });
});
