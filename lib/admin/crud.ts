import "server-only";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { invalidate, type CacheTag } from "@/lib/cache";
import { mergeTranslations } from "@/lib/i18n-content";
import { slugify } from "@/lib/utils";
import { sanitizeRichText } from "@/lib/sanitize";
import { cleanMediaPath, isSitePath } from "@/lib/media-path";
import { OWN_PAGE_CATEGORIES } from "@/lib/category-path";
import { FormError } from "./form-error";
import { translatableFields, type FieldDef, type ResourceDef } from "./resources";

/* eslint-disable @typescript-eslint/no-explicit-any */
export function delegate(def: ResourceDef): any {
  return (prisma as any)[def.model];
}

function dmmfModel(def: ResourceDef) {
  return Prisma.dmmf.datamodel.models.find((m) => m.name.toLowerCase() === def.model.toLowerCase());
}

function nullable(def: ResourceDef, field: string): boolean {
  const f = dmmfModel(def)?.fields.find((x) => x.name === field);
  return f ? !f.isRequired : true;
}

const clean = (max: number) => z.string().trim().max(max);
/** The largest whole number the database column holds. */
const INT_MAX = 2_147_483_647;

/** Validation messages in plain words; the field's label is put in front of them. */
const plainWords: z.ZodErrorMap = (issue, ctx) => {
  switch (issue.code) {
    case "too_big":
      if (issue.type === "string") return { message: `is too long (at most ${issue.maximum} characters)` };
      if (issue.type === "array") return { message: `can have at most ${issue.maximum} items` };
      return { message: Number(issue.maximum) >= INT_MAX ? "is too large a number" : `can be at most ${issue.maximum}` };
    case "too_small":
      return { message: issue.type === "number" ? `cannot be less than ${issue.minimum}` : "is too short" };
    case "invalid_type":
      if (issue.expected === "integer") return { message: "must be a whole number, without decimals" };
      if (issue.expected === "number") return { message: "must be a number" };
      if (issue.received === "undefined" || issue.received === "null") return { message: "is required" };
      return { message: "is not filled in correctly" };
    default:
      return { message: ctx.defaultError };
  }
};

/** A photo or video on this website; videos may also be a link to another website. */
function mediaSchema(video: boolean) {
  return clean(2000)
    .transform(cleanMediaPath)
    .refine((v) => !v || isSitePath(v) || (video && /^https:\/\/[^\s"'<>]+$/.test(v)), video ? "must be an uploaded video" : "must be an uploaded photo. Links to other websites do not show, so upload the photo instead");
}

function fieldSchema(def: ResourceDef, f: FieldDef): z.ZodTypeAny {
  const isNullable = nullable(def, f.name);
  const emptyTo = (v: string) => (v === "" && isNullable ? null : v);
  switch (f.type) {
    case "select": {
      // Only the listed choices (or empty, when the field is optional).
      const allowed = new Set((f.options ?? []).map((o) => o.value));
      const ok = (v: string) => !allowed.size || allowed.has(v);
      return f.required
        ? clean(500).min(1, "is required").refine(ok, "is not one of the choices")
        : clean(500)
            .nullish()
            .refine((v) => !v || ok(v), "is not one of the choices")
            .transform((v) => emptyTo(v ?? ""));
    }
    case "image":
    case "video": {
      const media = mediaSchema(f.type === "video");
      return f.required ? media.refine((v) => !!v, "is required") : media.nullish().transform((v) => emptyTo(v ?? ""));
    }
    case "text":
    case "slug":
      return f.required ? clean(500).min(1, "is required") : clean(500).nullish().transform((v) => emptyTo(v ?? ""));
    case "textarea":
      return f.required ? clean(10_000).min(1, "is required") : clean(10_000).nullish().transform((v) => emptyTo(v ?? ""));
    case "richtext":
      return f.required
        ? z
            .string()
            .max(400_000)
            .transform(sanitizeRichText)
            .refine((v) => v.replace(/<[^>]*>/g, "").trim().length > 0 || /<(img|iframe|table)\b/.test(v), "is required")
        : z
            .string()
            .max(400_000)
            .nullish()
            .transform((v) => emptyTo(sanitizeRichText(v ?? "")));
    case "number":
    case "float": {
      let n = f.type === "number" ? z.number().int() : z.number();
      // Prices, seats and counts are never negative; the sort order may be.
      n = n.min(f.min ?? (f.name === "sortOrder" ? -1_000_000 : 0));
      n = n.max(f.max ?? INT_MAX);
      const base = z.preprocess((v) => (v === "" || v === undefined ? null : typeof v === "string" ? Number(v) : v), n.nullable());
      return f.required ? base.refine((v) => v !== null, "is required") : base.transform((v) => (v === null && !isNullable ? 0 : v));
    }
    case "boolean":
      return z.boolean().default(false);
    case "images":
      return z
        .array(mediaSchema(false))
        .max(200)
        .default([])
        .transform((a) => a.filter(Boolean));
    case "strings":
    case "multiselect":
      return z
        .array(z.string().trim().max(2000))
        .max(200)
        .default([])
        .transform((a) => a.filter(Boolean));
    case "categories":
      return z.array(z.string().max(40)).max(20).default([]);
    case "datetime":
      return z
        .string()
        .nullish()
        .transform((v, ctx) => {
          if (!v) return new Date();
          const d = new Date(v);
          if (Number.isNaN(d.getTime())) {
            ctx.addIssue({ code: z.ZodIssueCode.custom, message: "is not a valid date" });
            return z.NEVER;
          }
          return d;
        });
  }
}

/** Addresses the website itself uses; a simple page with one of these would never open. */
const TAKEN_PAGES = new Set(
  "admin api media uploads videos share en ar airport-transfers blog booking car-rental compare desert-safari family-cars large-vehicles luxury-cars off-road supercars travel-packages vehicle sitemap robots".split(" "),
);

/** "/old-page" from whatever was typed or pasted for this website (a full link too); other websites stay as they are. */
function sitePath(raw: string) {
  const v = raw.trim();
  const path = cleanMediaPath(v);
  return path.startsWith("/") ? path + (/\?[^#]*/.exec(v)?.[0] ?? "") : v;
}

/** Parses an admin form payload into Prisma data. */
export function parsePayload(def: ResourceDef, body: Record<string, unknown>) {
  const shape: Record<string, z.ZodTypeAny> = {};
  for (const f of def.fields) shape[f.name] = fieldSchema(def, f);
  const parsed = z.object(shape).safeParse(body, { errorMap: plainWords });
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const field = String(issue.path[0] ?? "");
    const label = def.fields.find((f) => f.name === field)?.label ?? field;
    throw new FormError(`${label} ${issue.message}.`, field);
  }
  const data = parsed.data as Record<string, unknown>;

  // An empty address is made from the name and may get a number to stay unique; a typed one is kept as typed.
  let autoSlug = false;
  for (const f of def.fields) {
    if (f.type === "slug") {
      autoSlug = !data[f.name];
      const s = slugify(String(data[f.name] || (f.from ? data[f.from] : "") || "")).slice(0, 90).replace(/-+$/, "");
      if (!s) throw new FormError(`${f.label}: type a short address in English letters, e.g. mercedes-g63.`, f.name);
      data[f.name] = s;
    }
  }
  if (def.model === "page" && TAKEN_PAGES.has(String(data.slug))) throw new FormError(`The address /${data.slug} already belongs to a page of the website. Type a different one.`, "slug");

  if (def.model === "redirect") {
    const src = sitePath(String(data.source)).split(/[?#]/)[0];
    if (!src.startsWith("/")) throw new FormError("Old path must start with /, e.g. /old-page.", "source");
    data.source = src.length > 1 ? src.replace(/\/+$/, "") : src;
    if (data.source === "/") throw new FormError("The homepage cannot be redirected: visitors could not open it any more.", "source");
    if (/^\/(admin|api|_next|uploads|media|videos)(\/|$)/i.test(String(data.source))) throw new FormError(`Addresses under ${String(data.source).split("/").slice(0, 2).join("/")} are used by the system and cannot be redirected.`, "source");
    const dest = sitePath(String(data.destination));
    if (!dest.startsWith("/") && !/^https?:\/\//.test(dest)) throw new FormError("New path or URL must start with / or https://.", "destination");
    data.destination = dest;
    if (samePath(dest, String(data.source))) throw new FormError("New path cannot be the same as the old path.", "destination");
  }

  // Relations are written separately.
  const categories = def.fields.some((f) => f.type === "categories") ? (data.categories as string[]) : null;
  delete data.categories;
  return { data, categories, autoSlug };
}

const pathKey = (p: string) => p.split(/[?#]/)[0].toLowerCase().replace(/(.)\/+$/, "$1");
const samePath = (a: string, b: string) => pathKey(a) === pathKey(b);

/** Refuses a redirect that leads back to itself through other redirects: the browser would never stop. */
async function checkLoop(source: string, destination: string, id?: string) {
  const rows = await prisma.redirect.findMany({ where: { isActive: true, ...(id ? { NOT: { id } } : {}) }, select: { source: true, destination: true } });
  const next = new Map(rows.map((r) => [pathKey(r.source), pathKey(r.destination)]));
  let at: string | undefined = pathKey(destination);
  for (let i = 0; at && i <= rows.length; i++) {
    if (at === pathKey(source)) throw new FormError("This would go in a circle: another redirect already leads from the new path back to the old one.", "destination");
    at = next.get(at);
  }
}

/** Makes sure no other item has this address. */
async function settleSlug(def: ResourceDef, data: Record<string, unknown>, auto: boolean, id?: string) {
  const f = def.fields.find((x) => x.type === "slug");
  if (!f) return;
  const base = String(data[f.name]);
  const rows: Record<string, unknown>[] = await delegate(def).findMany({ where: { [f.name]: { startsWith: base }, ...(id ? { NOT: { id } } : {}) }, select: { [f.name]: true, [def.titleField]: true } });
  const taken = new Map(rows.map((r) => [String(r[f.name]), String(r[def.titleField])]));
  if (!taken.has(base)) return;
  if (!auto) throw new FormError(`${f.label}: "${base}" is already used by "${taken.get(base)}". Type a different one, or leave it empty.`, f.name, 409);
  let n = 2;
  while (taken.has(`${base}-${n}`)) n++;
  data[f.name] = `${base}-${n}`;
}

/** Empty English lines are not saved, so the Arabic line next to each of them goes too; the rest stay in pairs. */
function pairedArabic(def: ResourceDef, body: Record<string, unknown>): unknown {
  if (!body.ar || typeof body.ar !== "object") return body.ar;
  const ar = { ...(body.ar as Record<string, unknown>) };
  for (const f of translatableFields(def)) {
    const en = body[f.name];
    const list = ar[f.name];
    if (f.type === "strings" && Array.isArray(en) && Array.isArray(list)) ar[f.name] = list.slice(0, en.length).filter((_, i) => typeof en[i] === "string" && en[i].trim());
  }
  return ar;
}

/** Arabic values for the translatable fields: strings and string lists only. */
export function parseArabic(def: ResourceDef, ar: unknown): Record<string, unknown> | undefined {
  if (!ar || typeof ar !== "object") return undefined;
  const out: Record<string, unknown> = {};
  for (const f of translatableFields(def)) {
    const v = (ar as Record<string, unknown>)[f.name];
    if (typeof v === "string") out[f.name] = f.type === "richtext" ? sanitizeRichText(v.slice(0, 400_000)) : v.slice(0, 400_000);
    else if (Array.isArray(v)) out[f.name] = v.map((x) => (typeof x === "string" ? x.slice(0, 2000) : ""));
  }
  return out;
}

export function include(def: ResourceDef) {
  return def.model === "vehicle" ? { categories: { select: { id: true, slug: true, name: true } } } : undefined;
}

const AUTO_NOTE = "Added automatically when the address changed";

/** After an address change the old link leads to the new one, so Google results and shared links keep working. */
async function keepOldLink(def: ResourceDef, before: Record<string, unknown>, after: Record<string, unknown>) {
  if (!["vehicle", "blogPost", "page"].includes(def.model)) return null;
  const from = before.slug ? def.publicPath?.(before) : null;
  const to = def.publicPath?.(after);
  if (!to) return null;
  // A page that exists must not be redirected away by an older automatic redirect.
  await prisma.redirect.deleteMany({ where: { source: to, note: AUTO_NOTE } });
  if (!from || from === to || !before.isPublished) return null;
  await prisma.redirect.updateMany({ where: { destination: from }, data: { destination: to } });
  await prisma.redirect.upsert({ where: { source: from }, update: { destination: to, permanent: true, isActive: true, note: AUTO_NOTE }, create: { source: from, destination: to, permanent: true, note: AUTO_NOTE } });
  return from;
}

/** Places that remember a vehicle by its address follow the change. */
async function followVehicle(from: string, to: string) {
  await prisma.vehicleCategory.updateMany({ where: { heroVehicleSlug: from }, data: { heroVehicleSlug: to } });
  const docs = await prisma.pageContent.findMany();
  for (const d of docs) {
    const old = JSON.stringify(d.data);
    const next = old.replaceAll(`"featuredVehicleSlug":${JSON.stringify(from)}`, `"featuredVehicleSlug":${JSON.stringify(to)}`);
    if (next !== old) await prisma.pageContent.update({ where: { key: d.key }, data: { data: JSON.parse(next) } });
  }
}

export async function createItem(def: ResourceDef, body: Record<string, unknown>) {
  const { data, categories, autoSlug } = parsePayload(def, body);
  await settleSlug(def, data, autoSlug);
  if (def.model === "redirect") await checkLoop(String(data.source), String(data.destination));
  if (def.kind) data.translations = mergeTranslations({}, parseArabic(def, pairedArabic(def, body)));
  if (categories) data.categories = { connect: await existingCategories(categories) };
  const row = await delegate(def).create({ data, include: include(def) });
  await keepOldLink(def, {}, row);
  invalidate(...(def.tags as CacheTag[]));
  return row;
}

/** Categories deleted in another tab meanwhile are left out instead of failing the save. */
async function existingCategories(ids: string[]) {
  return prisma.vehicleCategory.findMany({ where: { id: { in: ids } }, select: { id: true } });
}

export async function updateItem(def: ResourceDef, id: string, body: Record<string, unknown>) {
  const existing = await delegate(def).findUnique({ where: { id } });
  if (!existing) throw Object.assign(new Error("Not found"), { code: "P2025" });
  const { data, categories, autoSlug } = parsePayload(def, body);
  await settleSlug(def, data, autoSlug, id);
  if (def.model === "redirect") await checkLoop(String(data.source), String(data.destination), id);
  if (def.model === "vehicleCategory" && existing.slug !== data.slug && OWN_PAGE_CATEGORIES.includes(existing.slug)) {
    throw new FormError(`The address /${existing.slug} belongs to a page of the website and cannot be changed. Change the name instead.`, "slug");
  }
  if (def.kind && body.ar !== undefined) data.translations = mergeTranslations(existing.translations, parseArabic(def, pairedArabic(def, body)));
  if (categories) data.categories = { set: await existingCategories(categories) };
  const row = await delegate(def).update({ where: { id }, data, include: include(def) });
  const oldLink = await keepOldLink(def, existing, row);
  if (def.model === "vehicle" && existing.slug !== row.slug) {
    await followVehicle(existing.slug, row.slug);
    invalidate("page-content");
  }
  invalidate(...(def.tags as CacheTag[]), ...(oldLink ? (["redirects"] as CacheTag[]) : []));
  return oldLink ? { ...row, redirectedFrom: oldLink } : row;
}

export async function deleteItem(def: ResourceDef, id: string) {
  const row = await delegate(def).delete({ where: { id } });
  invalidate(...(def.tags as CacheTag[]));
  return row;
}

export function titleOf(def: ResourceDef, row: Record<string, unknown>) {
  return String(row[def.titleField] ?? "").slice(0, 120);
}
