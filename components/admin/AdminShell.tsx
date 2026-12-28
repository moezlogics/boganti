"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRightLeft,
  BadgeDollarSign,
  Car,
  ExternalLink,
  FileText,
  FolderTree,
  History,
  House,
  Image as ImageIcon,
  Inbox,
  LayoutDashboard,
  LayoutTemplate,
  Lock,
  LogOut,
  Mail,
  Map,
  Menu,
  MessageCircleQuestion,
  Newspaper,
  Plane,
  SearchCheck,
  Settings,
  Star,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { SessionUser } from "@/lib/auth";

type NavItem = { href: string; label: string; icon: LucideIcon; badge?: number; superOnly?: boolean };

const GROUPS = (newLeads: number): { label: string; items: NavItem[] }[] => [
  {
    label: "",
    items: [
      { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
      { href: "/admin/leads", label: "Booking requests", icon: Inbox, badge: newLeads },
    ],
  },
  {
    label: "What you sell",
    items: [
      { href: "/admin/vehicles", label: "Vehicles & buggies", icon: Car },
      { href: "/admin/categories", label: "Car categories", icon: FolderTree },
      { href: "/admin/packages", label: "Tours & packages", icon: Map },
      { href: "/admin/packages?placements=rental-plans", label: "Pricing plans", icon: BadgeDollarSign },
      { href: "/admin/transfers", label: "Airport transfers", icon: Plane },
    ],
  },
  {
    label: "Website content",
    items: [
      { href: "/admin/content/home", label: "Homepage & hero photo", icon: House },
      { href: "/admin/content", label: "Page texts & photos", icon: LayoutTemplate },
      { href: "/admin/reviews", label: "Customer reviews", icon: Star },
      { href: "/admin/blog", label: "Blog", icon: Newspaper },
      { href: "/admin/faqs", label: "FAQ", icon: MessageCircleQuestion },
      { href: "/admin/pages", label: "Terms & other pages", icon: FileText },
      { href: "/admin/media", label: "Media library", icon: ImageIcon },
    ],
  },
  {
    label: "SEO",
    items: [
      { href: "/admin/meta", label: "Page titles (Google)", icon: SearchCheck },
      { href: "/admin/redirects", label: "Redirects", icon: ArrowRightLeft },
    ],
  },
  {
    label: "Settings",
    items: [
      { href: "/admin/settings", label: "Site settings", icon: Settings },
      { href: "/admin/subscribers", label: "Newsletter", icon: Mail },
      { href: "/admin/users", label: "Admin users", icon: Users, superOnly: true },
      { href: "/admin/audit", label: "Activity log", icon: History },
      { href: "/admin/password", label: "Change password", icon: Lock },
    ],
  },
];

export function AdminShell({ user, newLeads, logo, children }: { user: SessionUser; newLeads: number; logo: React.ReactNode; children: React.ReactNode }) {
  const pathname = usePathname();
  const search = useSearchParams();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname, search]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // Links with a query (e.g. Pricing plans) are active only when that filter is on; the plain
  // link for the same page is active otherwise.
  const links = GROUPS(0).flatMap((g) => g.items.map((i) => i.href));
  const linkedQueries = links.filter((h) => h.includes("?"));
  const isActive = (href: string) => {
    if (href === "/admin") return pathname === "/admin";
    const [path, query] = href.split("?");
    const onPath = pathname === path || pathname.startsWith(`${path}/`);
    if (!onPath) return false;
    // "Homepage & hero photo" has its own link, so "Page texts & photos" is not active there.
    if (links.some((h) => h.startsWith(`${path}/`) && pathname === h)) return false;
    if (query) return [...new URLSearchParams(query)].every(([k, v]) => search.get(k) === v);
    return !linkedQueries.some((h) => h.startsWith(`${path}?`) && [...new URLSearchParams(h.split("?")[1])].every(([k, v]) => search.get(k) === v));
  };

  async function logout() {
    await fetch("/api/admin/auth/logout", { method: "POST" }).catch(() => undefined);
    router.replace("/admin/login");
    router.refresh();
  }

  const nav = (drawer: boolean) => (
    <div className="flex h-full flex-col">
      <div className={cn("flex h-16 items-center gap-2.5 border-b px-4", drawer && "pe-14")}>
        {logo}
        <Link href="/admin" className="flex-1 font-semibold tracking-tight">
          Boganti Admin
        </Link>
        <a href="/" target="_blank" rel="noopener" className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
          Site <ExternalLink className="h-3 w-3" />
        </a>
      </div>
      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4" aria-label="Admin">
        {GROUPS(newLeads).map((group) => (
          <div key={group.label || "main"}>
            {group.label && <p className="mb-1 px-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{group.label}</p>}
            <ul className="space-y-0.5">
              {group.items
                .filter((i) => !i.superOnly || user.role === "SUPER_ADMIN")
                .map((item) => {
                  const active = isActive(item.href);
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "flex items-center gap-2.5 rounded-md px-2 py-2 text-sm transition-colors",
                          active ? "bg-ink font-medium text-white" : "text-foreground/80 hover:bg-accent hover:text-foreground",
                        )}
                      >
                        <item.icon className={cn("h-4 w-4 shrink-0", active && "text-gold")} aria-hidden />
                        <span className="flex-1 truncate">{item.label}</span>
                        {!!item.badge && <span className="rounded-full bg-gold px-1.5 text-xs font-semibold tabular-nums text-ink">{item.badge}</span>}
                      </Link>
                    </li>
                  );
                })}
            </ul>
          </div>
        ))}
      </nav>
      <div className="border-t p-3">
        <p className="truncate px-2 text-sm font-medium">{user.name}</p>
        <p className="truncate px-2 text-xs text-muted-foreground">
          {user.email} · {user.role === "SUPER_ADMIN" ? "Super admin" : "Admin"}
        </p>
        <button type="button" onClick={logout} className="mt-2 flex w-full items-center gap-2.5 rounded-md px-2 py-2 text-sm text-foreground/80 hover:bg-accent hover:text-foreground">
          <LogOut className="h-4 w-4" aria-hidden /> Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b bg-card/95 px-4 backdrop-blur lg:hidden">
        <Link href="/admin" className="flex items-center gap-2 font-semibold tracking-tight">
          {logo} Boganti Admin
        </Link>
        <button type="button" onClick={() => setOpen(true)} className="relative rounded-md p-2 hover:bg-accent" aria-label="Open menu" aria-expanded={open}>
          <Menu className="h-5 w-5" />
          {newLeads > 0 && <span className="absolute end-1 top-1 h-2 w-2 rounded-full bg-gold" aria-hidden />}
        </button>
      </header>
      <aside className="fixed inset-y-0 start-0 z-40 hidden w-64 border-e bg-card lg:block">{nav(false)}</aside>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Admin menu">
          <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 start-0 w-72 max-w-[85vw] bg-card shadow-xl">
            <button type="button" onClick={() => setOpen(false)} className="absolute end-2 top-3 rounded-md p-2 hover:bg-accent" aria-label="Close menu">
              <X className="h-5 w-5" />
            </button>
            {nav(true)}
          </div>
        </div>
      )}
      <main className="lg:ps-64">
        <div className="mx-auto max-w-6xl p-4 sm:p-6 lg:p-8">{children}</div>
      </main>
    </div>
  );
}
