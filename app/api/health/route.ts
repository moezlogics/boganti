import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

/** GET /api/health — used by uptime checks and the deploy script. */
export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({ status: "healthy", database: "connected", timestamp: new Date().toISOString() });
  } catch {
    return NextResponse.json({ status: "unhealthy", database: "disconnected", timestamp: new Date().toISOString() }, { status: 503 });
  }
}
