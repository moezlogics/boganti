import { NextResponse } from "next/server";
import { z } from "zod";
import { audit, hashPassword, withAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

type Ctx = { params: Promise<{ id: string }> };
const select = { id: true, email: true, name: true, role: true, isActive: true, lastLoginAt: true, createdAt: true } as const;

const Body = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  role: z.enum(["ADMIN", "SUPER_ADMIN"]).optional(),
  isActive: z.boolean().optional(),
  password: z.string().min(10, "must be at least 10 characters").max(200).optional(),
});

export const PATCH = withAdmin<Ctx>(
  async (req, ctx, user) => {
    const { id } = await ctx.params;
    const b = Body.parse(await req.json());
    if (id === user.id && (b.isActive === false || b.role === "ADMIN")) {
      return NextResponse.json({ error: "You cannot deactivate yourself or remove your own super admin role." }, { status: 400 });
    }
    const row = await prisma.user.update({
      where: { id },
      data: { name: b.name, role: b.role, isActive: b.isActive, ...(b.password ? { passwordHash: await hashPassword(b.password) } : {}) },
      select,
    });
    await audit(user, "update", "user", id, `${row.email}${b.password ? " (password reset)" : ""}`);
    return NextResponse.json({ data: row });
  },
  { superAdmin: true },
);

export const DELETE = withAdmin<Ctx>(
  async (_req, ctx, user) => {
    const { id } = await ctx.params;
    if (id === user.id) return NextResponse.json({ error: "You cannot delete your own account." }, { status: 400 });
    const row = await prisma.user.delete({ where: { id }, select });
    await audit(user, "delete", "user", id, row.email);
    return NextResponse.json({ data: { id } });
  },
  { superAdmin: true },
);
