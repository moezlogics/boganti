import Link from "next/link";
import { ArrowRight, Car, FileText, Inbox, Map, Newspaper, Plane, Star } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { LeadBadge, leadTypeLabel } from "@/components/admin/lead-labels";

export const metadata = { title: "Dashboard" };

async function stats() {
  const since = new Date(Date.now() - 30 * 86_400_000);
  const [newLeads, leads30, confirmed30, vehicles, packages, transfers, posts, reviews, recent, hiddenVehicles, missingAr] = await Promise.all([
    prisma.lead.count({ where: { status: "NEW" } }),
    prisma.lead.count({ where: { createdAt: { gte: since }, status: { not: "SPAM" } } }),
    prisma.lead.count({ where: { createdAt: { gte: since }, status: { in: ["CONFIRMED", "COMPLETED"] } } }),
    prisma.vehicle.count({ where: { isPublished: true } }),
    prisma.package.count({ where: { isPublished: true } }),
    prisma.transferClass.count({ where: { isPublished: true } }),
    prisma.blogPost.count({ where: { isPublished: true } }),
    prisma.testimonial.count({ where: { isPublished: true } }),
    prisma.lead.findMany({ orderBy: { createdAt: "desc" }, take: 6, where: { status: { not: "SPAM" } } }),
    prisma.vehicle.count({ where: { isPublished: false } }),
    prisma.blogPost.findMany({ where: { isPublished: true }, select: { translations: true } }),
  ]);
  const postsWithoutArabicBody = missingAr.filter((p) => !((p.translations as { ar?: { content?: string } })?.ar?.content || "").trim()).length;
  return { newLeads, leads30, confirmed30, vehicles, packages, transfers, posts, reviews, recent, hiddenVehicles, postsWithoutArabicBody };
}

export default async function Dashboard() {
  const s = await stats();
  const cards = [
    { label: "Vehicles on the site", value: s.vehicles, href: "/admin/vehicles", icon: Car },
    { label: "Tours & packages", value: s.packages, href: "/admin/packages", icon: Map },
    { label: "Transfer classes", value: s.transfers, href: "/admin/transfers", icon: Plane },
    { label: "Blog articles", value: s.posts, href: "/admin/blog", icon: Newspaper },
    { label: "Customer reviews", value: s.reviews, href: "/admin/reviews", icon: Star },
  ];
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-sans text-2xl font-semibold tracking-tight">Dashboard</h1>
        <p className="mt-1 text-sm text-muted-foreground">Booking requests from the website and what is published.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Link href="/admin/leads?status=NEW" className="rounded-xl border bg-ink p-5 text-white shadow-sm transition hover:-translate-y-0.5">
          <Inbox className="h-5 w-5 text-gold" />
          <p className="mt-3 text-3xl font-semibold tabular-nums">{s.newLeads}</p>
          <p className="text-sm text-white/70">New booking requests</p>
        </Link>
        <div className="rounded-xl border bg-card p-5 shadow-sm">
          <p className="text-3xl font-semibold tabular-nums">{s.leads30}</p>
          <p className="text-sm text-muted-foreground">Requests in the last 30 days</p>
        </div>
        <div className="rounded-xl border bg-card p-5 shadow-sm">
          <p className="text-3xl font-semibold tabular-nums">{s.confirmed30}</p>
          <p className="text-sm text-muted-foreground">Confirmed or completed (30 days)</p>
        </div>
      </div>

      <section className="rounded-xl border bg-card shadow-sm">
        <div className="flex items-center justify-between border-b p-4">
          <h2 className="font-sans text-base font-semibold">Latest requests</h2>
          <Link href="/admin/leads" className="inline-flex items-center gap-1 text-sm font-medium text-gold-dark hover:underline">
            All requests <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        {s.recent.length === 0 ? (
          <p className="p-6 text-sm text-muted-foreground">No requests yet. They appear here as soon as someone books on the website.</p>
        ) : (
          <ul className="divide-y">
            {s.recent.map((l) => (
              <li key={l.id}>
                <Link href={`/admin/leads?open=${l.id}`} className="flex items-center gap-3 p-4 hover:bg-accent/40">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{l.name}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {leadTypeLabel(l.type)}
                      {l.itemLabel ? ` · ${l.itemLabel}` : ""} · {l.createdAt.toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Dubai" })}
                    </p>
                  </div>
                  <LeadBadge status={l.status} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {cards.map((c) => (
          <Link key={c.href} href={c.href} className="rounded-xl border bg-card p-4 shadow-sm transition hover:border-gold">
            <c.icon className="h-5 w-5 text-gold-dark" />
            <p className="mt-2 text-2xl font-semibold tabular-nums">{c.value}</p>
            <p className="text-xs text-muted-foreground">{c.label}</p>
          </Link>
        ))}
      </div>

      {(s.hiddenVehicles > 0 || s.postsWithoutArabicBody > 0) && (
        <section className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <p className="font-semibold">Worth a look</p>
          <ul className="mt-2 list-disc space-y-1 ps-5">
            {s.hiddenVehicles > 0 && (
              <li>
                {s.hiddenVehicles} vehicle(s) are hidden from the website. <Link className="underline" href="/admin/vehicles">Review vehicles</Link>
              </li>
            )}
            {s.postsWithoutArabicBody > 0 && (
              <li>
                {s.postsWithoutArabicBody} blog article(s) have no Arabic text yet, so Arabic visitors read them in English. <Link className="underline" href="/admin/blog">Open the blog</Link>
              </li>
            )}
          </ul>
        </section>
      )}

      <section className="rounded-xl border bg-card p-4 text-sm shadow-sm">
        <p className="flex items-center gap-2 font-semibold">
          <FileText className="h-4 w-4" /> Quick links
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {[
            ["/admin/content/home", "Homepage & hero photo"],
            ["/admin/content", "Edit page texts"],
            ["/admin/vehicles/new", "Add a vehicle"],
            ["/admin/packages/new", "Add a tour"],
            ["/admin/blog/new", "Write an article"],
            ["/admin/settings", "Phone & WhatsApp"],
          ].map(([href, label]) => (
            <Link key={href} href={href} className="rounded-full border px-3 py-1.5 hover:border-gold hover:bg-gold/10">
              {label}
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
