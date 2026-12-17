import { NextResponse } from "next/server";
import { z } from "zod";
import { audit, hashPassword, withAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const select = { id: true, email: true, name: true, role: true, isActive: true, lastLoginAt: true, createdAt: true } as const;

export const GET = withAdmin(async () => {
  const rows = await prisma.user.findMany({ select, orderBy: { createdAt: "asc" } });
  return NextResponse.json({ data: rows });
});

const Body = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().toLowerCase().email().max(160),
  password: z.string().min(10, "must be at least 10 characters").max(200),
  role: z.enum(["ADMIN", "SUPER_ADMIN"]).default("ADMIN"),
});

export const POST = withAdmin(
  async (req, _ctx, user) => {
    const b = Body.parse(await req.json());
    const row = await prisma.user.create({ data: { name: b.name, email: b.email, role: b.role, passwordHash: await hashPassword(b.password) }, select });
    await audit(user, "create", "user", row.id, `${row.email} (${row.role})`);
    return NextResponse.json({ data: row }, { status: 201 });
  },
  { superAdmin: true },
);
