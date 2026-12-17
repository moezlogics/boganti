import Link from "next/link";
import { ChevronRight, Globe, LayoutTemplate } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { PAGE_LIST } from "@/lib/content/pages";
import { AdminHeaderStatic } from "@/components/admin/static";

export const metadata = { title: "Page texts & photos" };

export default async function ContentIndex() {
  const rows = await prisma.pageContent.findMany({ select: { key: true, updatedAt: true } }).catch(() => []);
  const updated = Object.fromEntries(rows.map((r) => [r.key, r.updatedAt]));
  return (
    <div>
      <AdminHeaderStatic title="Page texts & photos" description="Headlines, texts, photos, badges and buttons of every page, in English and Arabic. Vehicles, tours, prices and reviews are edited in their own sections." />
      <ul className="divide-y overflow-hidden rounded-xl border bg-card shadow-sm">
        {PAGE_LIST.map((p) => (
          <li key={p.key}>
            <Link href={`/admin/content/${p.key}`} className="flex items-center gap-3 p-4 hover:bg-accent/40">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-gold/15 text-gold-dark">{p.path ? <LayoutTemplate className="h-5 w-5" /> : <Globe className="h-5 w-5" />}</span>
              <span className="min-w-0 flex-1">
                <span className="block font-medium">{p.label}</span>
                <span className="block text-xs text-muted-foreground">
                  {p.path ?? "Every page"}
                  {updated[p.key] ? ` · edited ${new Date(updated[p.key]).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}` : " · original text"}
                </span>
              </span>
              <ChevronRight className="h-4 w-4 text-muted-foreground" />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
