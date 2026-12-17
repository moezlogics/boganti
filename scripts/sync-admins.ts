/**
 * Makes the admin accounts listed in .env the only active ones.
 *
 *   npm run admins:sync
 *
 * Reads ADMIN_1_EMAIL / ADMIN_1_PASSWORD / ADMIN_1_NAME / ADMIN_1_ROLE, then
 * ADMIN_2_..., ADMIN_3_... up to ADMIN_20_. Each listed account is created or
 * updated (password, name and role from .env) and switched on; every other
 * account is switched off. setup.sh runs this once; run it again whenever you
 * change the admin lines in .env, or to reset a forgotten password.
 * Passwords are never printed.
 */
import { PrismaClient, type UserRole } from "@prisma/client";
import bcrypt from "bcryptjs";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

function loadEnv() {
  const file = join(process.cwd(), ".env");
  if (!existsSync(file)) return;
  for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (!m || m[1] in process.env) continue;
    let v = m[2];
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
    process.env[m[1]] = v;
  }
}

type Admin = { email: string; password: string; name: string; role: UserRole };

function readAdmins(): Admin[] {
  const admins: Admin[] = [];
  const problems: string[] = [];
  for (let n = 1; n <= 20; n++) {
    const get = (k: string) => (process.env[`ADMIN_${n}_${k}`] ?? "").trim();
    const email = get("EMAIL").toLowerCase();
    const password = process.env[`ADMIN_${n}_PASSWORD`] ?? "";
    if (!email && !password) continue;
    const role = (get("ROLE") || (n === 1 ? "SUPER_ADMIN" : "ADMIN")).toUpperCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) problems.push(`ADMIN_${n}_EMAIL is not a valid email address`);
    if (password.length < 10 || /^CHANGE_ME/i.test(password)) problems.push(`ADMIN_${n}_PASSWORD must be at least 10 characters (and not CHANGE_ME)`);
    if (password.length > 200) problems.push(`ADMIN_${n}_PASSWORD is longer than 200 characters`);
    if (role !== "SUPER_ADMIN" && role !== "ADMIN") problems.push(`ADMIN_${n}_ROLE must be SUPER_ADMIN or ADMIN`);
    if (admins.some((a) => a.email === email)) problems.push(`ADMIN_${n}_EMAIL repeats an earlier admin`);
    admins.push({ email, password, name: get("NAME") || "Boganti Admin", role: role as UserRole });
  }
  if (!admins.length) problems.push("no admin found: set ADMIN_1_EMAIL and ADMIN_1_PASSWORD in .env");
  else if (!admins.some((a) => a.role === "SUPER_ADMIN")) problems.push("at least one admin needs ROLE SUPER_ADMIN");
  if (problems.length) {
    console.error("Admin settings in .env need fixing:\n  - " + problems.join("\n  - "));
    process.exit(1);
  }
  return admins;
}

async function main() {
  loadEnv();
  const admins = readAdmins();
  const prisma = new PrismaClient();
  try {
    for (const a of admins) {
      const passwordHash = await bcrypt.hash(a.password, 12);
      await prisma.user.upsert({
        where: { email: a.email },
        create: { email: a.email, name: a.name, role: a.role, passwordHash, isActive: true },
        update: { name: a.name, role: a.role, passwordHash, isActive: true },
      });
      console.log(`  active admin: ${a.email} (${a.role})`);
    }
    const off = await prisma.user.updateMany({
      where: { email: { notIn: admins.map((a) => a.email) }, isActive: true },
      data: { isActive: false },
    });
    if (off.count) console.log(`  switched off ${off.count} admin account(s) that are not in .env`);
    await prisma.auditLog.create({
      data: { userEmail: "server", action: "update", entity: "users", summary: `Admin accounts synced from .env (${admins.length} active)` },
    });
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
