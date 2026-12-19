"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { SocialIcon } from "./SocialIcon";
import { Check, Clock, Star, Users, Sunrise, Sunset, Moon, Zap, Crown, LayoutGrid, Heart } from "lucide-react";
import { cn, money, percentOff } from "@/lib/utils";

export type FilterPackage = {
  slug: string;
  title: string;
  tagline: string | null;
  badge: string | null;
  filterTag: string | null;
  rating: number | null;
  reviewCount: number | null;
  duration: string | null;
  timeWindow: string | null;
  groupSize: string | null;
  price: number | null;
  oldPrice: number | null;
  image: string | null;
  inclusions: string[];
  highlights: string[];
  featured: boolean;
  /** wa.me link, or null when this package hides the WhatsApp button. */
  whatsapp?: string | null;
};

const ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  grid: LayoutGrid,
  sunrise: Sunrise,
  sunset: Sunset,
  moon: Moon,
  zap: Zap,
  crown: Crown,
  heart: Heart,
};

type Labels = { featured: string; more: string; book: string; save: string };

export function PackageFilter({ packages, filters, labels }: { packages: FilterPackage[]; filters: { id: string; icon: string; label: string }[]; labels: Labels }) {
  const [active, setActive] = useState("all");
  const list = useMemo(() => (active === "all" ? packages : packages.filter((p) => p.filterTag === active)), [active, packages]);
  const featured = active === "all" ? list.find((p) => p.featured) : undefined;
  const rest = featured ? list.filter((p) => p !== featured) : list;

  return (
    <>
      <div className="no-scrollbar sticky top-[var(--header-h)] z-20 -mx-4 mb-10 flex gap-2 overflow-x-auto bg-background/90 px-4 py-3 backdrop-blur-md md:mx-0 md:justify-center md:bg-transparent md:px-0 md:backdrop-blur-0" role="tablist">
        {filters.map((f) => {
          const I = ICONS[f.icon] ?? LayoutGrid;
          const on = f.id === active;
          return (
            <button
              key={f.id}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => setActive(f.id)}
              className={cn(
                "flex shrink-0 items-center gap-2 rounded-full border px-5 py-2.5 text-sm font-semibold transition",
                on ? "border-gold bg-gradient-luxury text-ink shadow-luxury" : "border-border bg-card hover:border-gold/60",
              )}
            >
              <I className="h-4 w-4" /> {f.label}
            </button>
          );
        })}
      </div>

      {featured && <FeaturedCard p={featured} labels={labels} />}

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {rest.map((p) => (
          <Card key={p.slug} p={p} labels={labels} />
        ))}
      </div>
    </>
  );
}

function Meta({ p, dark }: { p: FilterPackage; dark?: boolean }) {
  return (
    <div className={cn("flex flex-wrap gap-x-4 gap-y-1.5 text-xs", dark ? "text-white/70" : "text-muted-foreground")}>
      {p.duration && (
        <span className="flex items-center gap-1.5">
          <Clock className="h-3.5 w-3.5 text-gold" /> {p.duration}
        </span>
      )}
      {p.groupSize && (
        <span className="flex items-center gap-1.5">
          <Users className="h-3.5 w-3.5 text-gold" /> {p.groupSize}
        </span>
      )}
      {p.rating ? (
        <span className="flex items-center gap-1.5">
          <Star className="h-3.5 w-3.5 fill-gold text-gold" /> {p.rating.toFixed(1)}
          {p.reviewCount ? <span>({money(p.reviewCount)})</span> : null}
        </span>
      ) : null}
    </div>
  );
}

function PriceRow({ p, labels, dark }: { p: FilterPackage; labels: Labels; dark?: boolean }) {
  const off = percentOff(p.price, p.oldPrice);
  return (
    <div className="flex items-end justify-between gap-3">
      <div>
        {p.oldPrice ? (
          <p className={cn("text-xs line-through", dark ? "text-white/50" : "text-muted-foreground")}>
            AED {money(p.oldPrice)}
            {off ? <span className="ms-2 rounded bg-red-600 px-1.5 py-0.5 text-[0.65rem] font-bold text-white no-underline">{labels.save} {off}%</span> : null}
          </p>
        ) : null}
        <p className="font-display text-3xl font-bold text-gold">
          <span className="text-base">AED </span>
          {money(p.price)}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {p.whatsapp && <WhatsappIcon href={p.whatsapp} name={p.title} dark={dark} />}
        <Link href={`/booking?type=package&item=${p.slug}`} className="btn-gold px-6 py-3">
          {labels.book}
        </Link>
      </div>
    </div>
  );
}

function WhatsappIcon({ href, name, dark }: { href: string; name: string; dark?: boolean }) {
  const t = useTranslations("common");
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${t("whatsapp")}: ${name}`}
      title={t("whatsapp")}
      className={cn(
        "grid h-11 w-11 place-items-center rounded-full text-whatsapp transition-colors hover:bg-whatsapp hover:text-white",
        dark ? "bg-whatsapp/15" : "bg-whatsapp/10",
      )}
    >
      <SocialIcon network="WhatsApp" className="h-5 w-5" />
    </a>
  );
}

function FeaturedCard({ p, labels }: { p: FilterPackage; labels: Labels }) {
  return (
    <article id={p.slug} className="mb-10 grid scroll-mt-40 overflow-hidden rounded-[2rem] bg-primary text-white shadow-elegant lg:grid-cols-2">
      <div className="relative min-h-[280px]">
        {p.image && <Image src={p.image} alt={p.title} fill sizes="(min-width:1024px) 50vw, 100vw" className="object-cover" />}
        <span className="absolute start-4 top-4 rounded-full bg-gradient-luxury px-4 py-1.5 text-xs font-bold text-ink">⭐ {labels.featured}</span>
      </div>
      <div className="flex flex-col p-7 md:p-10">
        {p.badge && <span className="w-fit rounded-full bg-red-600 px-3 py-1 text-xs font-bold">{p.badge}</span>}
        <h3 className="mt-4 font-display text-3xl font-bold md:text-4xl">{p.title}</h3>
        {p.tagline && <p className="mt-1 text-gold-light">{p.tagline}</p>}
        <div className="mt-4">
          <Meta p={p} dark />
          {p.timeWindow && <p className="mt-2 text-xs text-white/60">{p.timeWindow}</p>}
        </div>
        <ul className="mt-6 grid grid-cols-1 gap-2 text-sm text-white/85 sm:grid-cols-2">
          {p.inclusions.map((i) => (
            <li key={i} className="flex items-start gap-2">
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-gold" /> {i}
            </li>
          ))}
        </ul>
        <div className="mt-auto border-t border-white/10 pt-6" style={{ marginTop: "2rem" }}>
          <PriceRow p={p} labels={labels} dark />
        </div>
      </div>
    </article>
  );
}

function Card({ p, labels }: { p: FilterPackage; labels: Labels }) {
  const shown = p.inclusions.slice(0, 4);
  const more = p.inclusions.length - shown.length;
  return (
    <article id={p.slug} className="card-lux flex scroll-mt-40 flex-col">
      <div className="relative aspect-[16/10]">
        {p.image && <Image src={p.image} alt={p.title} fill sizes="(min-width:1024px) 33vw, (min-width:640px) 50vw, 92vw" className="object-cover" />}
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
        {p.badge && <span className="absolute start-3 top-3 rounded-full bg-gradient-luxury px-3 py-1 text-xs font-bold text-ink">{p.badge}</span>}
        <div className="absolute bottom-3 start-4 end-4">
          <h3 className="font-display text-2xl font-bold text-white">{p.title}</h3>
          {p.tagline && <p className="text-sm text-gold-light">{p.tagline}</p>}
        </div>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <Meta p={p} />
        {p.highlights.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-2">
            {p.highlights.map((h) => (
              <li key={h} className="rounded-full bg-gold/10 px-3 py-1 text-xs font-medium text-gold-dark">
                {h}
              </li>
            ))}
          </ul>
        )}
        <ul className="mt-4 space-y-1.5 text-sm text-foreground/80">
          {shown.map((i) => (
            <li key={i} className="flex items-start gap-2">
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-gold" /> {i}
            </li>
          ))}
          {more > 0 && (
            <li className="ps-6 text-xs font-medium text-gold-dark">
              +{more} {labels.more}
            </li>
          )}
        </ul>
        <div className="mt-auto border-t border-border pt-5" style={{ marginTop: "1.5rem" }}>
          <PriceRow p={p} labels={labels} />
        </div>
      </div>
    </article>
  );
}
