import { NextResponse } from "next/server";
import { audit, withAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { saveUpload } from "@/lib/upload";
import { mediaUsage } from "@/lib/admin/media-usage";

/** Every uploaded file, newest first. ?usage=1 also says where each one is used. */
export const GET = withAdmin(async (req) => {
  const withUsage = new URL(req.url).searchParams.get("usage") === "1";
  const [rows, used] = await Promise.all([prisma.media.findMany({ orderBy: { createdAt: "desc" }, take: 5000 }), withUsage ? mediaUsage() : null]);
  return NextResponse.json({ data: used ? rows.map((r) => ({ ...r, usedIn: used.get(r.url) ?? [] })) : rows });
});

/** POST multipart/form-data with "file". One file per request; the admin sends several requests for many photos. */
export const POST = withAdmin(async (req, _ctx, user) => {
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "The file did not arrive completely. Try again." }, { status: 400 });
  const saved = await saveUpload(file);
  const row = await prisma.media.create({ data: { url: saved.url, name: saved.name, mime: saved.mime, size: saved.size } });
  await audit(user, "create", "media", row.id, saved.name);
  return NextResponse.json({ data: row }, { status: 201 });
});
