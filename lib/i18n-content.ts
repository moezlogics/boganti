/**
 * Per-locale content. English lives in the regular columns; Arabic overrides
 * live in `translations.ar` (rows) or `dataAr` (page documents) and fall back
 * to English for anything left empty.
 */

export const LOCALES = ["en", "ar"] as const;
export type Locale = (typeof LOCALES)[number];

export function isLocale(value: unknown): value is Locale {
  return value === "en" || value === "ar";
}

type WithTranslations = { translations?: unknown } & Record<string, any>;

export function hasValue(v: unknown): boolean {
  if (v === null || v === undefined) return false;
  if (typeof v === "string") return v.replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").trim().length > 0;
  if (Array.isArray(v)) return v.some(hasValue);
  if (typeof v === "object") return Object.values(v as object).some(hasValue);
  return true;
}

export function arBlock(entity: WithTranslations | null | undefined): Record<string, unknown> {
  const t = entity?.translations;
  if (!t || typeof t !== "object") return {};
  const ar = (t as Record<string, unknown>).ar;
  return ar && typeof ar === "object" ? (ar as Record<string, unknown>) : {};
}

/** Field value for the locale, falling back to English. */
export function tr<T = string>(entity: WithTranslations | null | undefined, field: string, locale: Locale): T {
  if (locale === "ar") {
    const v = arBlock(entity)[field];
    if (hasValue(v)) {
      // Lists translate item by item: keep English where an item is empty.
      const en = entity?.[field];
      if (Array.isArray(v) && Array.isArray(en)) return en.map((e, i) => (hasValue(v[i]) ? v[i] : e)) as T;
      return v as T;
    }
  }
  return entity?.[field] as T;
}

/** Copy of a row with every translatable field resolved for the locale. */
export function localize<T extends WithTranslations>(entity: T, fields: readonly string[], locale: Locale): T {
  if (locale === "en") return entity;
  const out: Record<string, unknown> = { ...entity };
  for (const f of fields) out[f] = tr(entity, f, locale);
  return out as T;
}

/** Merge a partial Arabic block into an existing translations object. */
export function mergeTranslations(existing: unknown, ar: Record<string, unknown> | undefined): Record<string, unknown> {
  const base = existing && typeof existing === "object" ? { ...(existing as Record<string, unknown>) } : {};
  if (!ar) return base;
  const cleaned: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(ar)) if (hasValue(v)) cleaned[k] = v;
  base.ar = cleaned;
  return base;
}

/**
 * Stored English page data over the code defaults: stored values win, keys
 * added to the defaults later are filled in, and stored lists replace the
 * default lists entirely (so deleted items stay deleted).
 */
export function withDefaults<T>(defaults: T, stored: unknown): T {
  if (stored === undefined || stored === null) return defaults;
  if (Array.isArray(defaults)) return (Array.isArray(stored) ? stored : defaults) as T;
  if (defaults && typeof defaults === "object") {
    if (typeof stored !== "object" || Array.isArray(stored)) return defaults;
    const out: Record<string, unknown> = { ...(stored as Record<string, unknown>) };
    for (const [k, v] of Object.entries(defaults as Record<string, unknown>)) {
      out[k] = withDefaults(v, (stored as Record<string, unknown>)[k]);
    }
    return out as T;
  }
  return typeof stored === typeof defaults ? (stored as T) : defaults;
}

/**
 * Arabic overlay: every non-empty Arabic string replaces the English one at
 * the same place; lists follow the English list item by item, and images,
 * numbers and switches always come from English.
 */
export function overlay<T>(en: T, ar: unknown): T {
  if (ar === undefined || ar === null) return en;
  if (Array.isArray(en)) {
    if (!Array.isArray(ar)) return en;
    return en.map((item, i) => overlay(item, ar[i])) as T;
  }
  if (en && typeof en === "object") {
    if (typeof ar !== "object" || Array.isArray(ar)) return en;
    const out: Record<string, unknown> = { ...(en as Record<string, unknown>) };
    for (const k of Object.keys(out)) out[k] = overlay(out[k], (ar as Record<string, unknown>)[k]);
    return out as T;
  }
  if (typeof en === "string" && typeof ar === "string" && hasValue(ar) && !looksLikeMedia(en)) return ar as T;
  return en;
}

function looksLikeMedia(v: string) {
  return /^\/(media|uploads|videos)\//.test(v) || /^https?:\/\//.test(v);
}
