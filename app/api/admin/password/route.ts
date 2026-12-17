import { NextResponse } from "next/server";
import { z } from "zod";
import { audit, hashPassword, verifyPassword, withAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const Body = z.object({ current: z.string().min(1).max(200), next: z.string().min(10, "must be at least 10 characters").max(200) });

export const POST = withAdmin(async (req, _ctx, user) => {
  const b = Body.parse(await req.json());
  const row = await prisma.user.findUnique({ where: { id: user.id } });
  if (!row || !(await verifyPassword(b.current, row.passwordHash))) return NextResponse.json({ error: "Your current password is not correct." }, { status: 400 });
  await prisma.user.update({ where: { id: user.id }, data: { passwordHash: await hashPassword(b.next) } });
  await audit(user, "update", "user", user.id, "Changed own password");
  return NextResponse.json({ data: { ok: true } });
});
