import "server-only";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import type { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";

/**
 * Admin sessions: a signed JWT in an httpOnly cookie. The token only says who
 * is signed in; every request re-reads the user so a deactivated account or a
 * changed role takes effect at once.
 */
export const SESSION_COOKIE = "bg_admin";
const SESSION_DAYS = 14;

function secret(): string {
  const s = process.env.JWT_SECRET;
  if (!s || s.length < 32) throw new Error("JWT_SECRET is missing or shorter than 32 characters");
  return s;
}

export type SessionUser = { id: string; email: string; name: string; role: UserRole };

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}

export function signSession(userId: string): string {
  return jwt.sign({ sub: userId }, secret(), { expiresIn: `${SESSION_DAYS}d` });
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  };
}

/** The signed-in admin, or null. */
export async function getSessionUser(): Promise<SessionUser | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  let userId: string;
  try {
    const payload = jwt.verify(token, secret()) as { sub?: string };
    if (!payload.sub) return null;
    userId = payload.sub;
  } catch {
    return null;
  }
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true, name: true, role: true, isActive: true },
  });
  if (!user || !user.isActive) return null;
  return { id: user.id, email: user.email, name: user.name, role: user.role };
}

type Handler<C> = (req: Request, ctx: C, user: SessionUser) => Promise<Response> | Response;

/** Route handler wrapper: 401 unless an active admin is signed in. */
export function withAdmin<C = unknown>(handler: Handler<C>, opts: { superAdmin?: boolean } = {}) {
  return async (req: Request, ctx: C) => {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });
    if (opts.superAdmin && user.role !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "Only a super admin can do this." }, { status: 403 });
    }
    // Same-origin check for writes (cookies are sent cross-site on top-level POSTs).
    if (req.method !== "GET" && req.method !== "HEAD") {
      const origin = req.headers.get("origin");
      const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
      if (origin && host && new URL(origin).host !== host) {
        return NextResponse.json({ error: "Cross-site request blocked." }, { status: 403 });
      }
    }
    try {
      return await handler(req, ctx, user);
    } catch (err) {
      return errorResponse(err);
    }
  };
}

export function errorResponse(err: unknown) {
  const e = err as { name?: string; issues?: { path: (string | number)[]; message: string }[]; code?: string; message?: string; field?: string; status?: number };
  // Problems the person in the admin can fix: the message is written for them.
  if (e?.name === "FormError") return NextResponse.json({ error: e.message, field: e.field }, { status: e.status ?? 400 });
  if (e?.name === "ZodError" && e.issues) {
    const first = e.issues[0];
    const field = first?.path?.join(".") || "form";
    return NextResponse.json({ error: `${field}: ${first?.message}`, field, issues: e.issues }, { status: 400 });
  }
  if (e?.name === "SyntaxError") return NextResponse.json({ error: "The request did not arrive completely. Try again." }, { status: 400 });
  if (e?.code === "P2002") return NextResponse.json({ error: "That value is already used by another item (it must be unique)." }, { status: 409 });
  if (e?.code === "P2025") return NextResponse.json({ error: "Not found. It may have been deleted." }, { status: 404 });
  // Anything else is a server problem: the details go to the log, not to the screen.
  console.error(err);
  return NextResponse.json({ error: "Something went wrong on the server and nothing was saved. Try again in a minute." }, { status: 500 });
}

export async function audit(user: SessionUser, action: string, entity: string, entityId?: string | null, summary?: string) {
  try {
    await prisma.auditLog.create({
      data: { userId: user.id, userEmail: user.email, action, entity, entityId: entityId ?? null, summary: summary?.slice(0, 300) },
    });
  } catch {
    // Never fail a save because the log could not be written.
  }
}
