"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { Car, ChevronDown, ChevronRight, Compass, Globe, Map, MessageCircle, Mountain, Newspaper, Phone, Plane, Scale, Sparkles, Truck, Users, Zap } from "lucide-react";
import { cn } from "@/lib/utils";
import { switchLocale } from "@/lib/locale-cookie";
import { Sheet } from "./Sheet";

const LANGS = [
  { code: "en" as const, label: "English", short: "EN" },
  { code: "ar" as const, label: "العربية", short: "عربي" },
];

type Props = {
  logo: string;
  siteName: string;
  badgeValue: string;
  badgeLabel: string;
  bookLabel: string;
  arabicEnabled: boolean;
  carLinks: { href: string; label: string }[];
  phoneHref?: string | null;
  whatsappHref?: string | null;
};

const CAR_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  "/luxury-cars": Car,
  "/family-cars": Users,
  "/supercars": Zap,
  "/large-vehicles": Truck,
};

export function SiteHeader({ logo, siteName, badgeValue, badgeLabel, bookLabel, arabicEnabled, carLinks: carItems, phoneHref, whatsappHref }: Props) {
  const t = useTranslations("nav");
  const common = useTranslations("common");
  const locale = useLocale();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const carLinks = carItems.map((l) => ({ ...l, icon: CAR_ICONS[l.href] ?? Car }));
  const offRoadLinks = [
    { href: "/desert-safari", label: t("desertTours"), icon: Mountain },
    { href: "/off-road", label: t("safariTours"), icon: Compass },
  ];

  const tiles = [
    { href: "/car-rental", label: t("carRental"), icon: Car },
    { href: "/travel-packages", label: t("travelPackages"), icon: Map },
    { href: "/desert-safari", label: t("desertTours"), icon: Mountain },
    { href: "/airport-transfers", label: t("airportTransfers"), icon: Plane },
  ];

  const isActive = (href: string) => pathname === href;
  const carActive = pathname === "/car-rental" || carLinks.some((l) => isActive(l.href));
  const offActive = offRoadLinks.some((l) => isActive(l.href));

  return (
    <header
      className={cn(
        "sticky top-0 z-50 w-full border-b transition-all duration-300",
        scrolled ? "border-border bg-background/95 shadow-sm backdrop-blur-xl" : "border-transparent bg-background/90 backdrop-blur-md",
      )}
    >
      <nav className="container flex h-[var(--header-h)] items-center justify-between gap-4" aria-label={t("mainNav")}>
        <Link href="/" className="flex shrink-0 items-center gap-3" aria-label={t("homeLink", { name: siteName })}>
          <Image src={logo} alt={t("logo", { name: siteName })} width={52} height={52} priority className="h-12 w-12 rounded-full object-cover ring-1 ring-gold/30 md:h-[52px] md:w-[52px]" />
        </Link>

        {/* Desktop menu */}
        <ul className="hidden items-center gap-0.5 xl:flex">
          <li>
            <NavLink href="/travel-packages" active={isActive("/travel-packages")}>
              {t("travelPackages")}
            </NavLink>
          </li>
          <Dropdown label={t("carRental")} href="/car-rental" active={carActive} links={carLinks} allLabel={t("allCarRental")} />
          <li>
            <NavLink href="/airport-transfers" active={isActive("/airport-transfers")}>
              <Plane className="h-4 w-4" aria-hidden />
              {t("airportTransfers")}
            </NavLink>
          </li>
          <Dropdown label={t("offRoad")} href="/off-road" active={offActive} links={offRoadLinks} />
          <li>
            <NavLink href="/blog" active={pathname.startsWith("/blog")}>
              {t("blog")}
            </NavLink>
          </li>
          <li>
            <NavLink href="#contact">{t("contact")}</NavLink>
          </li>
        </ul>

        <div className="flex items-center gap-2 md:gap-3">
          {arabicEnabled && <LanguageSwitch locale={locale} />}
          <div className="hidden items-baseline gap-1.5 2xl:flex">
            <span className="font-display text-xl font-bold text-gold">{badgeValue}</span>
            <span className="text-xs text-muted-foreground">{badgeLabel}</span>
          </div>
          <Link href="/booking" className="btn-gold hidden px-5 py-2.5 sm:inline-flex">
            {bookLabel}
          </Link>
          <button
            type="button"
            className="flex h-11 w-11 items-center justify-center rounded-full bg-ink text-white transition active:scale-95 xl:hidden"
            aria-expanded={open}
            aria-haspopup="dialog"
            aria-label={t("menu")}
            onClick={() => setOpen(true)}
          >
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" aria-hidden>
              <path d="M4 8h16M4 16h10" className="rtl:origin-center rtl:-scale-x-100" />
            </svg>
          </button>
        </div>
      </nav>

      {/* Phone / tablet menu: a bottom sheet, like an app */}
      <Sheet open={open} onClose={() => setOpen(false)} title={t("menu")} mobileOnly className="xl:hidden">
        <div className="grid grid-cols-2 gap-2.5">
          {tiles.map((tile) => (
            <Link
              key={tile.href}
              href={tile.href}
              onClick={() => setOpen(false)}
              aria-current={isActive(tile.href) ? "page" : undefined}
              className={cn(
                "flex min-h-[92px] flex-col justify-between rounded-2xl border p-3.5 transition active:scale-[0.98]",
                isActive(tile.href) ? "border-gold bg-gold/10" : "border-border bg-secondary/60 hover:border-gold/50",
              )}
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-ink text-gold">
                <tile.icon className="h-5 w-5" aria-hidden />
              </span>
              <span className="text-[0.95rem] font-semibold leading-tight">{tile.label}</span>
            </Link>
          ))}
        </div>

        <p className="mb-2 mt-6 text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">{t("carRental")}</p>
        <div className="flex flex-wrap gap-2">
          {carLinks.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              onClick={() => setOpen(false)}
              className={cn("inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-medium transition active:scale-[0.97]", isActive(l.href) ? "border-gold bg-gold/15 text-gold-dark" : "border-border hover:border-gold/50")}
            >
              <l.icon className="h-4 w-4 text-gold" aria-hidden />
              {l.label}
            </Link>
          ))}
        </div>

        <p className="mb-1 mt-6 text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">{t("more")}</p>
        <div className="divide-y divide-border rounded-2xl border border-border">
          {[
            { href: "/off-road", label: t("safariTours"), icon: Compass },
            { href: "/compare", label: t("compare"), icon: Scale },
            { href: "/blog", label: t("blog"), icon: Newspaper },
            { href: "#contact", label: t("contact"), icon: Phone },
          ].map((l) => (
            <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className="flex min-h-12 items-center gap-3 px-4 text-[0.95rem] font-medium hover:bg-secondary/60">
              <l.icon className="h-4 w-4 text-gold" aria-hidden />
              <span className="flex-1">{l.label}</span>
              <ChevronRight className="h-4 w-4 text-muted-foreground rtl:rotate-180" aria-hidden />
            </Link>
          ))}
        </div>

        {arabicEnabled && (
          <div className="mt-6 grid grid-cols-2 gap-1 rounded-2xl bg-secondary p-1" role="group" aria-label={t("language")}>
            {LANGS.map((o) => (
              <button
                key={o.code}
                type="button"
                aria-pressed={o.code === locale}
                onClick={() => o.code !== locale && switchLocale(o.code)}
                className={cn("min-h-11 rounded-xl text-sm font-semibold transition", o.code === locale ? "bg-card text-foreground shadow-sm" : "text-muted-foreground")}
              >
                {o.label}
              </button>
            ))}
          </div>
        )}

        <div className="mt-4 grid grid-cols-2 gap-2.5">
          {phoneHref && (
            <a href={phoneHref} className="btn-dark min-h-12 py-3">
              <Phone className="h-4 w-4" aria-hidden />
              {common("call")}
            </a>
          )}
          {whatsappHref && (
            <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className={cn("btn-whatsapp min-h-12 py-3", !phoneHref && "col-span-2")}>
              <MessageCircle className="h-4 w-4" aria-hidden />
              {common("whatsapp")}
            </a>
          )}
          <Link href="/booking" onClick={() => setOpen(false)} className="btn-gold col-span-2 min-h-12 py-3.5">
            {bookLabel}
          </Link>
        </div>
        <p className="mt-4 text-center text-sm text-muted-foreground">
          <span className="font-display text-lg font-bold text-gold">{badgeValue}</span> {badgeLabel}
        </p>
      </Sheet>
    </header>
  );
}

function NavLink({ href, active, children }: { href: string; active?: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-2 text-[0.95rem] font-medium transition-colors hover:text-gold-dark",
        active ? "text-gold-dark" : "text-foreground/85",
      )}
      aria-current={active ? "page" : undefined}
    >
      {children}
    </Link>
  );
}

function Dropdown({
  label,
  href,
  active,
  links,
  allLabel,
}: {
  label: string;
  href: string;
  active: boolean;
  links: { href: string; label: string; icon: React.ComponentType<{ className?: string }> }[];
  allLabel?: string;
}) {
  const t = useTranslations("nav");
  const [open, setOpen] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const show = () => {
    if (timer.current) clearTimeout(timer.current);
    setOpen(true);
  };
  const hide = () => {
    timer.current = setTimeout(() => setOpen(false), 120);
  };
  return (
    <li className="relative" onMouseEnter={show} onMouseLeave={hide}>
      <div className="flex items-center">
        <NavLink href={href} active={active}>
          {label}
        </NavLink>
        <button
          type="button"
          aria-label={t("submenu", { label })}
          aria-expanded={open}
          className="-ms-2 rounded p-1 text-foreground/60 hover:text-gold-dark"
          onClick={() => setOpen((v) => !v)}
          onFocus={show}
        >
          <ChevronDown className={cn("h-4 w-4 transition-transform", open && "rotate-180")} />
        </button>
      </div>
      <div
        className={cn(
          "absolute start-0 top-full z-50 pt-2 transition-all duration-200",
          open ? "visible translate-y-0 opacity-100" : "invisible -translate-y-1 opacity-0",
        )}
      >
        <ul className="min-w-[220px] rounded-2xl border border-border bg-card p-2 shadow-elegant">
          {allLabel && (
            <li>
              <Link href={href} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold hover:bg-secondary" onClick={() => setOpen(false)}>
                <Sparkles className="h-4 w-4 text-gold" aria-hidden />
                {allLabel}
              </Link>
            </li>
          )}
          {links.map((l) => (
            <li key={l.href}>
              <Link href={l.href} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm hover:bg-secondary" onClick={() => setOpen(false)}>
                <l.icon className="h-4 w-4 text-gold" aria-hidden />
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </li>
  );
}

function LanguageSwitch({ locale }: { locale: string }) {
  const t = useTranslations("nav");
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, [open]);
  const options = LANGS;
  const current = options.find((o) => o.code === locale) ?? options[0];
  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={t("language")}
        className="flex h-10 items-center gap-1.5 rounded-full border border-gold/30 bg-gold/10 px-3 text-sm font-semibold text-foreground transition hover:bg-gold/20"
      >
        <Globe className="h-4 w-4 text-gold" aria-hidden />
        <span>{current.short}</span>
      </button>
      {open && (
        <ul role="listbox" className="absolute end-0 top-full z-50 mt-2 w-44 rounded-2xl border border-border bg-card p-1.5 shadow-elegant">
          {options.map((o) => (
            <li key={o.code}>
              <button
                type="button"
                role="option"
                aria-selected={o.code === locale}
                onClick={() => (o.code === locale ? setOpen(false) : switchLocale(o.code))}
                className={cn("flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm hover:bg-secondary", o.code === locale && "font-semibold text-gold-dark")}
              >
                {o.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
