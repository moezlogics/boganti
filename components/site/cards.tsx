import Image from "next/image";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { ArrowRight, Calendar, Check, Clock, Gauge, MapPin, Phone, Star, Timer, Users, Zap } from "lucide-react";
import type { BlogPost, Package, Testimonial, TransferClass, Vehicle } from "@prisma/client";
import { cn, money, percentOff } from "@/lib/utils";
import { mediaUrl } from "@/lib/url";
import { bookingHref } from "./blocks";
import { SocialIcon } from "./SocialIcon";

/** Round WhatsApp button next to Book on a card (only when the listing shows WhatsApp). */
function CardWhatsapp({ href, name, label, dark, size = "md" }: { href: string; name: string; label: string; dark?: boolean; size?: "sm" | "md" }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${label}: ${name}`}
      title={label}
      className={cn(
        "grid shrink-0 place-items-center rounded-full text-whatsapp transition-colors hover:bg-whatsapp hover:text-white active:scale-95",
        size === "sm" ? "h-9 w-9 sm:h-10 sm:w-10" : "h-11 w-11",
        dark ? "bg-whatsapp/15" : "bg-whatsapp/10",
      )}
    >
      <SocialIcon network="WhatsApp" className={size === "sm" ? "h-[18px] w-[18px]" : "h-5 w-5"} />
    </a>
  );
}

/** Round call button on a vehicle card. */
function CardCall({ href, name, label, dark }: { href: string; name: string; label: string; dark?: boolean }) {
  return (
    <a
      href={href}
      aria-label={`${label}: ${name}`}
      title={label}
      className={cn(
        "grid h-9 w-9 shrink-0 place-items-center rounded-full transition-colors active:scale-95 sm:h-10 sm:w-10",
        dark ? "bg-white/10 text-white hover:bg-white hover:text-ink" : "bg-secondary text-foreground hover:bg-ink hover:text-white",
      )}
    >
      <Phone className="h-4 w-4" />
    </a>
  );
}

const FALLBACK = "/media/dubai-luxury-car.jpg";

/* ------------------------------------------------------------------ Vehicle */

/**
 * A vehicle in a listing grid. Compact on phones, where grids show two cards
 * per row; the actions sit in one full-width row: Book, WhatsApp, Call.
 */
export function VehicleCard({
  v,
  priority,
  dark,
  className,
  whatsapp,
  call,
}: {
  v: Vehicle;
  priority?: boolean;
  dark?: boolean;
  className?: string;
  /** wa.me link for this vehicle, or null/undefined for no WhatsApp button. */
  whatsapp?: string | null;
  /** tel: link, or null/undefined for no call button. */
  call?: string | null;
}) {
  const t = useTranslations("common");
  const img = mediaUrl(v.images[0] || FALLBACK);
  const isBuggy = !!(v.price30Min || v.price60Min);
  const muted = dark ? "text-white/55" : "text-muted-foreground";
  return (
    <article
      className={cn(
        "group flex flex-col overflow-hidden rounded-2xl border transition-all duration-500 hover:-translate-y-1 sm:rounded-3xl",
        dark ? "border-white/10 bg-white/5 hover:border-gold/40" : "border-border bg-card shadow-card hover:shadow-elegant",
        className,
      )}
    >
      <Link href={`/vehicle/${v.slug}`} className="relative block aspect-[4/3] overflow-hidden" aria-label={v.name}>
        <Image src={img} alt={v.name} fill priority={priority} sizes="(min-width:1280px) 25vw, (min-width:1024px) 33vw, 50vw" className="object-cover transition-transform duration-700 group-hover:scale-105" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
        {v.badge && (
          <span className="absolute start-2 top-2 max-w-[85%] truncate rounded-full bg-gradient-luxury px-2 py-0.5 text-[10px] font-bold text-ink shadow sm:start-3 sm:top-3 sm:px-3 sm:py-1 sm:text-xs">{v.badge}</span>
        )}
        {v.typeLabel && (
          <span className="absolute end-3 top-3 hidden rounded-full bg-black/50 px-3 py-1 text-xs font-medium text-white backdrop-blur-sm sm:block">{v.typeLabel}</span>
        )}
        {v.horsepower ? (
          <span className="absolute bottom-2 start-2 flex items-center gap-1 rounded-full bg-black/50 px-2 py-0.5 text-[10px] font-semibold text-gold backdrop-blur-sm sm:bottom-3 sm:start-3 sm:px-2.5 sm:py-1 sm:text-xs">
            <Zap className="h-3 w-3 sm:h-3.5 sm:w-3.5" /> {v.horsepower} HP
          </span>
        ) : null}
      </Link>
      <div className="flex flex-1 flex-col p-3 sm:p-5">
        <h3 className={cn("line-clamp-2 font-display text-[15px] font-semibold leading-tight sm:text-xl", dark ? "text-white" : "text-foreground")}>
          <Link href={`/vehicle/${v.slug}`} className="hover:text-gold-dark">
            {v.name}
          </Link>
        </h3>
        {v.tagline && <p className={cn("mt-1 truncate text-xs sm:text-sm", muted)}>{v.tagline}</p>}
        <ul className={cn("mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px] sm:mt-4 sm:gap-x-4 sm:gap-y-2 sm:text-xs", dark ? "text-white/70" : "text-muted-foreground")}>
          {v.seats ? (
            <li className="flex items-center gap-1">
              <Users className="h-3.5 w-3.5 text-gold" /> {v.seats} {t("seats")}
            </li>
          ) : null}
          {v.topSpeed ? (
            <li className="flex items-center gap-1">
              <Gauge className="h-3.5 w-3.5 text-gold" /> {v.topSpeed}
            </li>
          ) : null}
          {v.acceleration ? (
            <li className="hidden items-center gap-1 sm:flex">
              <Timer className="h-3.5 w-3.5 text-gold" /> {v.acceleration}
            </li>
          ) : null}
        </ul>
        {/* Pushes price and buttons to the bottom, so they line up across a row. */}
        <div className="min-h-3.5 flex-1" />
        <div className={cn("border-t pt-3 sm:pt-4", dark ? "border-white/10" : "border-border")}>
          {isBuggy ? (
            <p className="font-display text-lg font-bold leading-none text-gold sm:text-2xl">
              <span className="text-xs sm:text-sm">AED </span>
              {money(v.price30Min)}
              <span className={cn("ms-1 font-sans text-[11px] font-normal sm:text-xs", muted)}>/ {t("minutes30")}</span>
            </p>
          ) : (
            <p className="font-display text-lg font-bold leading-none text-gold sm:text-2xl">
              <span className="text-xs sm:text-sm">AED </span>
              {money(v.pricePerDay)}
              <span className={cn("ms-1 font-sans text-[11px] font-normal sm:text-xs", muted)}>{t("perDay")}</span>
            </p>
          )}
          {!isBuggy && v.pricePerHour ? (
            <p className={cn("mt-1 text-[11px] sm:text-xs", muted)}>
              AED {money(v.pricePerHour)}
              {t("perHour")}
            </p>
          ) : null}
          <div className="mt-3 flex items-center gap-1.5 sm:gap-2">
            <Link href={bookingHref(isBuggy ? "buggy" : "car", v.slug)} className="btn-gold h-9 flex-1 rounded-full px-2 py-0 text-[13px] sm:h-10 sm:text-sm">
              {t("book")}
            </Link>
            {whatsapp && <CardWhatsapp href={whatsapp} name={v.name} label={t("whatsapp")} dark={dark} size="sm" />}
            {call && <CardCall href={call} name={v.name} label={t("call")} dark={dark} />}
          </div>
        </div>
      </div>
    </article>
  );
}

/* ------------------------------------------------------------------ Package */

export function PackageCard({
  p,
  bookLabel,
  className,
  showImage = true,
  moreLabel,
  maxIncludes = 4,
  whatsapp,
}: {
  p: Package;
  bookLabel?: string;
  className?: string;
  showImage?: boolean;
  moreLabel?: string;
  maxIncludes?: number;
  /** wa.me link for this package, or null/undefined for no WhatsApp button. */
  whatsapp?: string | null;
}) {
  const t = useTranslations("common");
  const off = percentOff(p.price, p.oldPrice);
  const list = p.highlights.length ? p.highlights : p.inclusions;
  const shown = list.slice(0, maxIncludes);
  const rest = list.length - shown.length;
  return (
    <article
      id={p.slug}
      className={cn(
        "group relative flex scroll-mt-28 flex-col overflow-hidden rounded-3xl border bg-card shadow-card transition-all duration-500 hover:-translate-y-1 hover:shadow-elegant",
        p.featured ? "border-gold/60 ring-1 ring-gold/30" : "border-border",
        className,
      )}
    >
      {showImage && p.image ? (
        <div className="relative aspect-[16/10] overflow-hidden">
          <Image src={mediaUrl(p.image)} alt={p.title} fill sizes="(min-width:1024px) 33vw, (min-width:640px) 50vw, 92vw" className="object-cover transition-transform duration-700 group-hover:scale-105" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
          {p.badge && <span className="absolute start-3 top-3 rounded-full bg-gradient-luxury px-3 py-1 text-xs font-bold uppercase tracking-wide text-ink">{p.badge}</span>}
          {off ? <span className="absolute end-3 top-3 rounded-full bg-red-600 px-2.5 py-1 text-xs font-bold text-white">-{off}%</span> : null}
        </div>
      ) : (
        p.badge && (
          <span className="absolute end-4 top-4 rounded-full bg-gradient-luxury px-3 py-1 text-xs font-bold uppercase tracking-wide text-ink">{p.badge}</span>
        )
      )}
      <div className="flex flex-1 flex-col p-6">
        <h3 className="pe-16 font-display text-xl font-semibold leading-snug text-foreground">{p.title}</h3>
        {p.tagline && <p className="mt-1 text-sm font-medium text-gold-dark">{p.tagline}</p>}
        {p.description && <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{p.description}</p>}
        <div className="mt-4 flex flex-wrap gap-2 text-xs text-muted-foreground">
          {p.duration && (
            <span className="flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1">
              <Clock className="h-3.5 w-3.5 text-gold" /> {p.duration}
            </span>
          )}
          {p.groupSize && (
            <span className="flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1">
              <Users className="h-3.5 w-3.5 text-gold" /> {p.groupSize}
            </span>
          )}
          {p.difficulty && (
            <span className="flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1">
              <Gauge className="h-3.5 w-3.5 text-gold" /> {p.difficulty}
            </span>
          )}
          {p.vehicleLabel && (
            <span className="flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1">
              <MapPin className="h-3.5 w-3.5 text-gold" /> {p.vehicleLabel}
            </span>
          )}
        </div>
        {shown.length > 0 && (
          <ul className="mt-5 grid gap-2 text-sm">
            {shown.map((h) => (
              <li key={h} className="flex items-start gap-2 text-foreground/80">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-gold" /> {h}
              </li>
            ))}
            {rest > 0 && (
              <li className="ps-6 text-xs font-medium text-gold-dark">
                +{rest} {moreLabel ?? ""}
              </li>
            )}
          </ul>
        )}
        <div className="min-h-6 flex-1" />
        <div className="flex items-end justify-between gap-3 border-t border-border pt-5">
          <div>
            {p.oldPrice && p.price && p.oldPrice > p.price ? <p className="text-xs text-muted-foreground line-through">AED {money(p.oldPrice)}</p> : null}
            <p className="font-display text-2xl font-bold text-gold">
              {p.priceLabel && !p.oldPrice ? (
                <span className="text-xl">{p.priceLabel}</span>
              ) : (
                <>
                  <span className="text-sm">AED </span>
                  {money(p.price)}
                </>
              )}
              {p.priceUnit && <span className="ms-1 font-sans text-xs font-normal text-muted-foreground">{p.priceUnit}</span>}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {whatsapp && <CardWhatsapp href={whatsapp} name={p.title} label={t("whatsapp")} />}
            <Link href={bookingHref("package", p.slug)} className="btn-gold px-5 py-2.5">
              {bookLabel ?? t("bookNow")}
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}

/* ------------------------------------------------------------------ Transfer */

export function TransferCard({
  c,
  labels,
}: {
  c: TransferClass;
  labels: { popular: string; guests: string; bags: string; from: string; book: string; more: string };
}) {
  const shown = c.features.slice(0, 5);
  const rest = c.features.length - shown.length;
  return (
    <article
      className={cn(
        "relative flex flex-col rounded-3xl border bg-card p-6 shadow-card transition-all duration-500 hover:-translate-y-1 hover:shadow-elegant md:p-7",
        c.featured ? "border-gold ring-1 ring-gold/40 lg:-translate-y-2" : "border-border",
      )}
    >
      {c.featured && (
        <span className="absolute -top-3 start-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-gradient-luxury px-4 py-1 text-xs font-bold text-ink shadow rtl:translate-x-1/2">
          {labels.popular}
        </span>
      )}
      <span className="text-4xl" aria-hidden>
        {c.icon}
      </span>
      <h3 className="mt-4 font-display text-2xl font-semibold">{c.name}</h3>
      <p className="mt-1 text-sm font-medium text-gold-dark">{c.vehicles}</p>
      {c.description && <p className="mt-2 text-sm text-muted-foreground">{c.description}</p>}
      <div className="mt-4 flex gap-4 text-sm text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <Users className="h-4 w-4 text-gold" /> {c.passengers} {labels.guests}
        </span>
        <span className="flex items-center gap-1.5">
          <BriefcaseIcon /> {c.luggage} {labels.bags}
        </span>
      </div>
      <ul className="mt-5 space-y-2 text-sm">
        {shown.map((f) => (
          <li key={f} className="flex items-start gap-2 text-foreground/80">
            <Check className="mt-0.5 h-4 w-4 shrink-0 text-gold" /> {f}
          </li>
        ))}
        {rest > 0 && (
          <li className="ps-6 text-xs font-medium text-gold-dark">
            +{rest} {labels.more}
          </li>
        )}
      </ul>
      <div className="mt-auto pt-6">
        <p className="text-xs text-muted-foreground">{labels.from}</p>
        <p className="font-display text-3xl font-bold text-gold">
          <span className="text-base">AED </span>
          {money(c.price)}
        </p>
        <Link href={bookingHref("transfer", c.slug)} className={cn("mt-4 w-full py-3", c.featured ? "btn-gold" : "btn-dark")}>
          {labels.book}
        </Link>
      </div>
    </article>
  );
}

function BriefcaseIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 text-gold" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <rect x="2" y="7" width="20" height="14" rx="2" />
      <path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2" />
    </svg>
  );
}

/* ------------------------------------------------------------------ Review */

export function ReviewCard({ r, dark }: { r: Testimonial; dark?: boolean }) {
  const isFlag = r.avatar && /\p{Extended_Pictographic}|[\u{1F1E6}-\u{1F1FF}]/u.test(r.avatar);
  return (
    <figure className={cn("flex h-full flex-col rounded-3xl border p-6 md:p-7", dark ? "border-white/10 bg-white/5" : "border-border bg-card shadow-card")}>
      <div className="flex gap-1 text-gold" aria-label={`${r.rating} / 5`}>
        {Array.from({ length: r.rating }).map((_, i) => (
          <Star key={i} className="h-4 w-4 fill-current" />
        ))}
      </div>
      <blockquote className={cn("mt-4 flex-1 text-base leading-relaxed", dark ? "text-white/85" : "text-foreground/85")}>“{r.body}”</blockquote>
      <figcaption className="mt-6 flex items-center gap-3">
        <span className={cn("flex h-12 w-12 items-center justify-center rounded-full font-display text-lg font-bold", isFlag ? "bg-secondary text-2xl" : "bg-gradient-luxury text-ink")}>
          {r.avatar || r.authorName.charAt(0)}
        </span>
        <span>
          <span className={cn("block font-semibold", dark ? "text-white" : "text-foreground")}>{r.authorName}</span>
          <span className={cn("block text-sm", dark ? "text-white/60" : "text-muted-foreground")}>
            {[r.location, r.vehicleLabel].filter(Boolean).join(" • ")}
          </span>
        </span>
      </figcaption>
    </figure>
  );
}

/* ------------------------------------------------------------------ Blog */

export function PostCard({ p, locale, featured, priority }: { p: BlogPost; locale: string; featured?: boolean; priority?: boolean }) {
  const t = useTranslations("common");
  const date = new Intl.DateTimeFormat(locale === "ar" ? "ar-AE" : "en-GB", { day: "numeric", month: "long", year: "numeric" }).format(p.publishedAt);
  return (
    <article className={cn("group flex flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-card transition-all duration-500 hover:-translate-y-1 hover:shadow-elegant", featured && "md:col-span-2 md:flex-row")}>
      <Link href={`/blog/${p.slug}`} className={cn("relative block overflow-hidden", featured ? "aspect-[16/10] md:aspect-auto md:w-1/2" : "aspect-[16/10]")} tabIndex={-1} aria-hidden>
        <Image src={mediaUrl(p.coverImage || FALLBACK)} alt="" fill priority={priority} sizes={featured ? "(min-width:768px) 40vw, 92vw" : "(min-width:1024px) 30vw, (min-width:768px) 45vw, 92vw"} className="object-cover transition-transform duration-700 group-hover:scale-105" />
        <span className="absolute start-4 top-4 rounded-full bg-gold px-3 py-1 text-xs font-semibold text-ink">{p.category}</span>
      </Link>
      <div className={cn("flex flex-1 flex-col p-6", featured && "md:p-8")}>
        <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 text-gold" />
            <time dateTime={p.publishedAt.toISOString()}>{date}</time>
          </span>
          <span className="flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-gold" /> {t("minRead", { n: p.readMinutes })}
          </span>
        </p>
        <h3 className={cn("mt-3 font-display font-semibold leading-snug text-foreground", featured ? "text-2xl md:text-3xl" : "text-xl")}>
          <Link href={`/blog/${p.slug}`} className="hover:text-gold-dark">
            {p.title}
          </Link>
        </h3>
        <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-muted-foreground">{p.excerpt}</p>
        <div className="mt-auto flex items-center justify-between pt-5">
          <span className="text-sm text-foreground/70">{p.author}</span>
          <Link href={`/blog/${p.slug}`} className="inline-flex items-center gap-1.5 text-sm font-semibold text-gold-dark hover:gap-2.5">
            {t("readMore")} <ArrowRight className="h-4 w-4 transition-all rtl:rotate-180" />
          </Link>
        </div>
      </div>
    </article>
  );
}
