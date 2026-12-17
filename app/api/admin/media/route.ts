import { NextResponse } from "next/server";
import { audit, withAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { saveUpload } from "@/lib/upload";

export const GET = withAdmin(async () => {
  const rows = await prisma.media.findMany({ orderBy: { createdAt: "desc" }, take: 500 });
  return NextResponse.json({ data: rows });
});

/** POST multipart/form-data with "file". */
export const POST = withAdmin(async (req, _ctx, user) => {
  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "No file received." }, { status: 400 });
  let saved;
  try {
    saved = await saveUpload(file);
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Upload failed" }, { status: 400 });
  }
  const row = await prisma.media.create({ data: { url: saved.url, name: saved.name, mime: saved.mime, size: saved.size } });
  await audit(user, "create", "media", row.id, saved.name);
  return NextResponse.json({ data: row }, { status: 201 });
});
