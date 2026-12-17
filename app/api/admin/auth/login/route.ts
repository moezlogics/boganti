import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { SESSION_COOKIE, audit, sessionCookieOptions, signSession, verifyPassword } from "@/lib/auth";
import { clientIp, hashIp, limited } from "@/lib/rate-limit";

const Body = z.object({ email: z.string().trim().toLowerCase().email().max(160), password: z.string().min(1).max(200) });

/** POST /api/admin/auth/login — sets the session cookie. */
export async function POST(req: NextRequest) {
  const key = hashIp(clientIp(req)) || "local";
  if (limited(`login:${key}`, 8, 15 * 60_000)) {
    return NextResponse.json({ error: "Too many attempts. Wait 15 minutes and try again." }, { status: 429 });
  }
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Enter your email and password." }, { status: 400 });
  const user = await prisma.user.findUnique({ where: { email: parsed.data.email } });
  // Same message for unknown email and wrong password.
  const ok = user?.isActive ? await verifyPassword(parsed.data.password, user.passwordHash) : false;
  if (!user || !ok) return NextResponse.json({ error: "Email or password is not correct." }, { status: 401 });

  await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  await audit({ id: user.id, email: user.email, name: user.name, role: user.role }, "login", "user", user.id, "Signed in");
  const res = NextResponse.json({ data: { name: user.name, role: user.role } });
  res.cookies.set(SESSION_COOKIE, signSession(user.id), sessionCookieOptions());
  return res;
}
