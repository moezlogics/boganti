import { NextResponse } from "next/server";
import { audit, withAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { invalidate, TAGS } from "@/lib/cache";
import { cleanMediaPath } from "@/lib/media-path";
import { SETTING_DEFAULTS, SETTING_FIELDS, type SettingKey, type SettingType } from "@/lib/settings";

export const GET = withAdmin(async () => {
  const rows = await prisma.setting.findMany();
  const map = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  const values = Object.fromEntries((Object.keys(SETTING_FIELDS) as SettingKey[]).map((k) => [k, k in map ? map[k] : SETTING_DEFAULTS[k]]));
  return NextResponse.json({ data: values });
});

/** Checks for keys whose value ends up inside a script, a meta tag or schema data. */
const FORMATS: Partial<Record<SettingKey, { re: RegExp; hint: string }>> = {
  GA_ID: { re: /^G-[A-Z0-9]{4,15}$/, hint: "use the measurement ID, like G-AB12CD34EF" },
  GSC_VERIFICATION: { re: /^[A-Za-z0-9_-]{8,120}$/, hint: "paste only the code from the content=\"…\" part" },
  BING_VERIFICATION: { re: /^[A-Za-z0-9_-]{8,120}$/, hint: "paste only the code from the content=\"…\" part" },
  GEO_LAT: { re: /^-?\d{1,2}(\.\d+)?$/, hint: "use a number like 25.2048" },
  GEO_LNG: { re: /^-?\d{1,3}(\.\d+)?$/, hint: "use a number like 55.2708" },
};

/** Checks every value first and saves them together, so a rejected form changes nothing. */
export const PUT = withAdmin(async (req, _ctx, user) => {
  const body = (await req.json()) as Record<string, unknown>;
  const updates: { key: SettingKey; value: string }[] = [];
  for (const key of Object.keys(SETTING_FIELDS) as SettingKey[]) {
    if (!(key in body)) continue;
    const field: { label: string; type: SettingType; min?: number; max?: number } = SETTING_FIELDS[key];
    let raw = body[key];
    if (field.type === "boolean") raw = raw === true || raw === "true" ? "true" : "false";
    if (typeof raw !== "string") continue;
    let value = raw.trim().slice(0, 2000);
    // People often paste the whole <meta … content="CODE"> tag; keep just the code.
    if ((key === "GSC_VERIFICATION" || key === "BING_VERIFICATION") && /content=/i.test(value)) value = /content=["']([^"']+)["']/i.exec(value)?.[1]?.trim() ?? value;
    if (key === "GA_ID") value = value.toUpperCase();
    if (field.type === "image") value = cleanMediaPath(value);
    const fail = (hint: string) => NextResponse.json({ error: `${field.label}: ${hint}` }, { status: 400 });
    if (value && field.type === "color" && !/^#[0-9a-f]{6}$/i.test(value)) return fail("use a colour like #EEAD2B");
    if (value && field.type === "url" && !/^https?:\/\/[^\s"'<>]+$/i.test(value)) return fail("must be a full link starting with https://");
    if (value && field.type === "image" && !/^(\/(?!\/)|https:\/\/)[^\s"'<>]+$/.test(value)) return fail("choose a picture from the media library");
    if (value && field.type === "size" && !(/^\d{1,3}$/.test(value) && Number(value) >= field.min! && Number(value) <= field.max!)) return fail(`use a number from ${field.min} to ${field.max}`);
    const format = FORMATS[key];
    if (value && format && !format.re.test(value)) return fail(format.hint);
    updates.push({ key, value });
  }
  await prisma.$transaction(updates.map(({ key, value }) => prisma.setting.upsert({ where: { key }, update: { value }, create: { key, value } })));
  const changed = updates.map((u) => u.key);
  invalidate(TAGS.settings);
  await audit(user, "update", "settings", null, changed.join(", "));
  return NextResponse.json({ data: { changed } });
});
