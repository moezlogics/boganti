import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { fail, handleError, ok } from "@/lib/api-helpers";
import { clientIp, hashIp, limited } from "@/lib/rate-limit";
import { estimate } from "@/lib/estimate";

const opt = (max: number) => z.string().trim().max(max).optional().or(z.literal(""));
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal(""));
const time = z.string().regex(/^\d{1,2}:\d{2}$/).optional().or(z.literal(""));

const LeadSchema = z.object({
  type: z.enum(["CAR", "BUGGY", "PACKAGE", "TRANSFER", "CUSTOM", "CONTACT"]),
  item: opt(120),
  name: z.string().trim().min(2).max(80),
  phone: z
    .string()
    .trim()
    .min(7)
    .max(24)
    .regex(/^[+0-9 ()-]+$/, "Use digits only"),
  email: z.string().trim().email().max(120).optional().or(z.literal("")),
  nationality: opt(60),
  rentalType: z.enum(["hourly", "daily", "weekly", "monthly", "30min", "60min", "one-way", "return"]).optional(),
  startDate: date,
  endDate: date,
  pickupTime: time,
  returnTime: time,
  pickupLocation: opt(200),
  dropoffLocation: opt(200),
  guests: z.coerce.number().int().min(1).max(60).optional(),
  flightNumber: opt(20),
  paymentMethod: z.enum(["cash", "card", "bank"]).optional(),
  message: opt(2000),
  pageUrl: opt(300),
  locale: z.enum(["en", "ar"]).default("en"),
  // Honeypot: real visitors never fill this hidden field.
  company: z.string().max(500).optional(),
});

/** POST /api/leads — every booking or enquiry from the site lands in the admin inbox. */
export async function POST(req: NextRequest) {
  try {
    const ipHash = hashIp(clientIp(req));
    if (ipHash && limited(`lead:${ipHash}`, 6)) return fail(429, "RATE_LIMITED", "Too many requests. Please call or WhatsApp us.");

    const raw = await req.json();
    // A filled spam trap gets the normal "thanks" before any check, so bots learn nothing.
    if (raw && typeof raw === "object" && (raw as { company?: unknown }).company) return ok({ id: "ignored" }, "Thanks", 201);
    const b = LeadSchema.parse(raw);
    if (b.startDate && b.endDate && b.endDate < b.startDate) return fail(400, "VALIDATION_ERROR", "End date must be after the start date");

    let vehicleId: string | null = null;
    let packageId: string | null = null;
    let transferClassId: string | null = null;
    let itemLabel: string | null = null;
    let est: number | null = null;
    const input = { rentalType: b.rentalType, startDate: b.startDate, endDate: b.endDate, pickupTime: b.pickupTime, returnTime: b.returnTime, guests: b.guests };

    if (b.item && (b.type === "CAR" || b.type === "BUGGY")) {
      const v = await prisma.vehicle.findFirst({ where: { slug: b.item, isPublished: true } });
      if (v) {
        vehicleId = v.id;
        itemLabel = v.name;
        est = estimate(v, { ...input, kind: b.type === "BUGGY" ? "buggy" : "car" })?.total ?? null;
      }
    } else if (b.item && b.type === "PACKAGE") {
      const p = await prisma.package.findFirst({ where: { slug: b.item, isPublished: true } });
      if (p) {
        packageId = p.id;
        itemLabel = p.title;
        est = estimate(p, { ...input, kind: "package" })?.total ?? null;
      }
    } else if (b.item && b.type === "TRANSFER") {
      const t = await prisma.transferClass.findFirst({ where: { slug: b.item, isPublished: true } });
      if (t) {
        transferClassId = t.id;
        itemLabel = t.name;
        est = estimate(t, { ...input, kind: "transfer" })?.total ?? null;
      }
    }

    const lead = await prisma.lead.create({
      data: {
        type: b.type,
        name: b.name,
        phone: b.phone,
        email: b.email || null,
        nationality: b.nationality || null,
        itemLabel,
        vehicleId,
        packageId,
        transferClassId,
        rentalType: b.rentalType || null,
        startDate: b.startDate ? new Date(b.startDate) : null,
        endDate: b.endDate ? new Date(b.endDate) : null,
        pickupTime: b.pickupTime || null,
        returnTime: b.returnTime || null,
        pickupLocation: b.pickupLocation || null,
        dropoffLocation: b.dropoffLocation || null,
        guests: b.guests ?? null,
        flightNumber: b.flightNumber || null,
        paymentMethod: b.paymentMethod || null,
        message: b.message || null,
        estimate: est,
        pageUrl: b.pageUrl || null,
        locale: b.locale,
        ipHash,
        userAgent: req.headers.get("user-agent")?.slice(0, 300) || null,
      },
      select: { id: true },
    });
    return ok({ id: lead.id, itemLabel, estimate: est }, "Request received", 201);
  } catch (error) {
    return handleError(error, "save your request");
  }
}
