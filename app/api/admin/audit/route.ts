import { NextResponse } from "next/server";
import { withAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const GET = withAdmin(async (req) => {
  const page = Math.max(1, Number(new URL(req.url).searchParams.get("page")) || 1);
  const take = 50;
  const [rows, total] = await Promise.all([prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, skip: (page - 1) * take, take }), prisma.auditLog.count()]);
  return NextResponse.json({ data: { rows, page, pages: Math.max(1, Math.ceil(total / take)) } });
});
