import "server-only";
import { prisma } from "@/lib/prisma";
import { PAGE_LIST } from "@/lib/content/pages";
import { SETTING_FIELDS, type SettingKey } from "@/lib/settings";

/** Where each uploaded file is used: "/uploads/…" → ["Vehicle: Mercedes G63", …]. */
export async function mediaUsage(): Promise<Map<string, string[]>> {
  const [vehicles, categories, packages, reviews, posts, pages, contents, metas, settings] = await Promise.all([
    prisma.vehicle.findMany({ select: { name: true, images: true, video: true } }),
    prisma.vehicleCategory.findMany({ select: { name: true, image: true } }),
    prisma.package.findMany({ select: { title: true, image: true } }),
    prisma.testimonial.findMany({ select: { authorName: true, avatar: true } }),
    prisma.blogPost.findMany({ select: { title: true, coverImage: true, content: true, translations: true } }),
    prisma.page.findMany({ select: { title: true, content: true, translations: true } }),
    prisma.pageContent.findMany({ select: { key: true, data: true } }),
    prisma.pageMeta.findMany({ select: { path: true, ogImage: true } }),
    prisma.setting.findMany({ select: { key: true, value: true } }),
  ]);
  const used = new Map<string, string[]>();
  const note = (place: string, value: unknown) => {
    for (const url of new Set(JSON.stringify(value ?? "").match(/\/uploads\/[\w\-./%]+/g) || [])) {
      const list = used.get(url);
      if (!list) used.set(url, [place]);
      else if (!list.includes(place)) list.push(place);
    }
  };
  for (const v of vehicles) note(`Vehicle: ${v.name}`, [v.images, v.video]);
  for (const c of categories) note(`Category: ${c.name}`, c.image);
  for (const p of packages) note(`Tour: ${p.title}`, p.image);
  for (const r of reviews) note(`Review: ${r.authorName}`, r.avatar);
  for (const b of posts) note(`Article: ${b.title}`, [b.coverImage, b.content, b.translations]);
  for (const p of pages) note(`Page: ${p.title}`, [p.content, p.translations]);
  for (const c of contents) note(`Page photos: ${PAGE_LIST.find((x) => x.key === c.key)?.label ?? c.key}`, c.data);
  for (const m of metas) note(`Share picture of ${m.path}`, m.ogImage);
  for (const s of settings) note(`Site settings: ${SETTING_FIELDS[s.key as SettingKey]?.label ?? s.key}`, s.value);
  return used;
}
