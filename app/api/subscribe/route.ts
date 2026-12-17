import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { fail, handleError, ok } from "@/lib/api-helpers";
import { clientIp, hashIp, limited } from "@/lib/rate-limit";

const Body = z.object({
  email: z.string().trim().toLowerCase().email().max(160),
  locale: z.enum(["en", "ar"]).default("en"),
  company: z.string().max(500).optional(),
});

/** POST /api/subscribe — newsletter sign-up from the blog section. */
export async function POST(req: NextRequest) {
  try {
    const key = hashIp(clientIp(req));
    if (key && limited(`sub:${key}`, 5)) return fail(429, "RATE_LIMITED", "Too many requests");
    const raw = await req.json();
    if (raw && typeof raw === "object" && (raw as { company?: unknown }).company) return ok({ subscribed: true }, "Thanks", 201);
    const body = Body.parse(raw);
    await prisma.subscriber.upsert({ where: { email: body.email }, update: {}, create: { email: body.email, locale: body.locale } });
    return ok({ subscribed: true }, "Subscribed", 201);
  } catch (error) {
    return handleError(error, "subscribe");
  }
}
