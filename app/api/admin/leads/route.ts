import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { withAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { LEAD_STATUSES, LEAD_TYPES } from "@/lib/placements";

/** GET /api/admin/leads?status=&type=&q=&page= — inbox with counts per status. */
export const GET = withAdmin(async (req) => {
  const url = new URL(req.url);
  const status = url.searchParams.get("status") || "";
  const type = url.searchParams.get("type") || "";
  const q = (url.searchParams.get("q") || "").trim();
  const page = Math.max(1, Number(url.searchParams.get("page")) || 1);
  const take = 30;

  const where: Prisma.LeadWhereInput = {};
  if ((LEAD_STATUSES as readonly string[]).includes(status)) where.status = status as Prisma.LeadWhereInput["status"];
  else where.status = { not: "SPAM" };
  if ((LEAD_TYPES as readonly string[]).includes(type)) where.type = type as Prisma.LeadWhereInput["type"];
  if (q) {
    where.OR = [
      { name: { contains: q, mode: "insensitive" } },
      { phone: { contains: q } },
      { email: { contains: q, mode: "insensitive" } },
      { itemLabel: { contains: q, mode: "insensitive" } },
    ];
  }
  const [rows, total, grouped] = await Promise.all([
    prisma.lead.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * take, take }),
    prisma.lead.count({ where }),
    prisma.lead.groupBy({ by: ["status"], _count: { _all: true } }),
  ]);
  const counts = Object.fromEntries(grouped.map((g) => [g.status, g._count._all]));
  return NextResponse.json({ data: { rows, total, page, pages: Math.max(1, Math.ceil(total / take)), counts } });
});
