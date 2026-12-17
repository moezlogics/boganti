import { NextResponse } from "next/server";
import { audit, withAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/** GET — list, or ?format=csv for a download. */
export const GET = withAdmin(async (req) => {
  const rows = await prisma.subscriber.findMany({ orderBy: { createdAt: "desc" } });
  if (new URL(req.url).searchParams.get("format") === "csv") {
    const csv = ["email,language,subscribed_at", ...rows.map((r) => `${r.email},${r.locale},${r.createdAt.toISOString()}`)].join("\n");
    return new NextResponse(csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="boganti-subscribers.csv"` } });
  }
  return NextResponse.json({ data: rows });
});

export const DELETE = withAdmin(async (req, _ctx, user) => {
  const id = new URL(req.url).searchParams.get("id") || "";
  const row = await prisma.subscriber.delete({ where: { id } });
  await audit(user, "delete", "subscriber", id, row.email);
  return NextResponse.json({ data: { id } });
});
