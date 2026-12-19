import "server-only";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { invalidate, type CacheTag } from "@/lib/cache";
import { mergeTranslations } from "@/lib/i18n-content";
import { slugify } from "@/lib/utils";
import { sanitizeRichText } from "@/lib/sanitize";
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
    case "text":
    case "slug":
    case "image":
    case "video":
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
      if (f.min !== undefined) n = n.min(f.min);
      if (f.max !== undefined) n = n.max(f.max);
      const base = z.preprocess((v) => (v === "" || v === undefined ? null : typeof v === "string" ? Number(v) : v), n.nullable());
      return f.required ? base.refine((v) => v !== null, "is required") : base.transform((v) => (v === null && !isNullable ? 0 : v));
    }
    case "boolean":
      return z.boolean().default(false);
    case "images":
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

/** Parses an admin form payload into Prisma data. */
export function parsePayload(def: ResourceDef, body: Record<string, unknown>) {
  const shape: Record<string, z.ZodTypeAny> = {};
  for (const f of def.fields) shape[f.name] = fieldSchema(def, f);
  const data = z.object(shape).parse(body) as Record<string, unknown>;

  for (const f of def.fields) {
    if (f.type === "slug") {
      const fromValue = f.from ? String(data[f.from] ?? "") : "";
      const s = slugify(String(data[f.name] || fromValue));
      if (!s) throw new z.ZodError([{ code: "custom", path: [f.name], message: "could not be created; type a slug" }]);
      data[f.name] = s;
    }
  }

  if (def.model === "redirect") {
    const src = String(data.source).trim();
    if (!src.startsWith("/")) throw new z.ZodError([{ code: "custom", path: ["source"], message: "must start with /" }]);
    data.source = src.length > 1 ? src.replace(/\/+$/, "") : src;
    const dest = String(data.destination).trim();
    if (!dest.startsWith("/") && !/^https?:\/\//.test(dest)) throw new z.ZodError([{ code: "custom", path: ["destination"], message: "must start with / or https://" }]);
    if (dest === data.source) throw new z.ZodError([{ code: "custom", path: ["destination"], message: "cannot be the same as the old path" }]);
  }

  // Relations are written separately.
  const categories = def.fields.some((f) => f.type === "categories") ? (data.categories as string[]) : null;
  delete data.categories;
  return { data, categories };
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

export async function createItem(def: ResourceDef, body: Record<string, unknown>) {
  const { data, categories } = parsePayload(def, body);
  if (def.kind) data.translations = mergeTranslations({}, parseArabic(def, body.ar));
  if (categories) data.categories = { connect: categories.map((id) => ({ id })) };
  const row = await delegate(def).create({ data, include: include(def) });
  invalidate(...(def.tags as CacheTag[]));
  return row;
}

export async function updateItem(def: ResourceDef, id: string, body: Record<string, unknown>) {
  const existing = await delegate(def).findUnique({ where: { id } });
  if (!existing) throw Object.assign(new Error("Not found"), { code: "P2025" });
  const { data, categories } = parsePayload(def, body);
  if (def.kind && body.ar !== undefined) data.translations = mergeTranslations(existing.translations, parseArabic(def, body.ar));
  if (categories) data.categories = { set: categories.map((cid) => ({ id: cid })) };
  const row = await delegate(def).update({ where: { id }, data, include: include(def) });
  invalidate(...(def.tags as CacheTag[]));
  return row;
}

export async function deleteItem(def: ResourceDef, id: string) {
  const row = await delegate(def).delete({ where: { id } });
  invalidate(...(def.tags as CacheTag[]));
  return row;
}

export function titleOf(def: ResourceDef, row: Record<string, unknown>) {
  return String(row[def.titleField] ?? "").slice(0, 120);
}
