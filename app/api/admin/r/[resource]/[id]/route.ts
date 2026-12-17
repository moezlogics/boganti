import { NextResponse } from "next/server";
import { audit, withAdmin } from "@/lib/auth";
import { getResource } from "@/lib/admin/resources";
import { deleteItem, delegate, include, titleOf, updateItem } from "@/lib/admin/crud";
import { invalidate, type CacheTag } from "@/lib/cache";

type Ctx = { params: Promise<{ resource: string; id: string }> };

export const GET = withAdmin<Ctx>(async (_req, ctx) => {
  const { resource, id } = await ctx.params;
  const def = getResource(resource);
  if (!def) return NextResponse.json({ error: "Unknown content type" }, { status: 404 });
  const row = await delegate(def).findUnique({ where: { id }, include: include(def) });
  if (!row) return NextResponse.json({ error: "Not found. It may have been deleted." }, { status: 404 });
  return NextResponse.json({ data: row });
});

export const PUT = withAdmin<Ctx>(async (req, ctx, user) => {
  const { resource, id } = await ctx.params;
  const def = getResource(resource);
  if (!def) return NextResponse.json({ error: "Unknown content type" }, { status: 404 });
  const row = await updateItem(def, id, await req.json());
  await audit(user, "update", def.singular, row.id, titleOf(def, row));
  return NextResponse.json({ data: row });
});

/** PATCH — quick toggles from the list (published, featured). */
export const PATCH = withAdmin<Ctx>(async (req, ctx, user) => {
  const { resource, id } = await ctx.params;
  const def = getResource(resource);
  if (!def) return NextResponse.json({ error: "Unknown content type" }, { status: 404 });
  const body = (await req.json()) as Record<string, unknown>;
  const allowed = ["isPublished", "featured", "isActive", "available", "showOnHome", "listed"];
  const data: Record<string, boolean> = {};
  for (const k of allowed) if (typeof body[k] === "boolean" && def.fields.some((f) => f.name === k)) data[k] = body[k] as boolean;
  if (!Object.keys(data).length) return NextResponse.json({ error: "Nothing to change" }, { status: 400 });
  const row = await delegate(def).update({ where: { id }, data, include: include(def) });
  invalidate(...(def.tags as CacheTag[]));
  await audit(user, "update", def.singular, row.id, `${titleOf(def, row)}: ${Object.entries(data).map(([k, v]) => `${k}=${v}`).join(", ")}`);
  return NextResponse.json({ data: row });
});

export const DELETE = withAdmin<Ctx>(async (_req, ctx, user) => {
  const { resource, id } = await ctx.params;
  const def = getResource(resource);
  if (!def) return NextResponse.json({ error: "Unknown content type" }, { status: 404 });
  const row = await deleteItem(def, id);
  await audit(user, "delete", def.singular, id, titleOf(def, row));
  return NextResponse.json({ data: { id } });
});
