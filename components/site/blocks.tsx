import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ChevronRight, Phone } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { Icon } from "./Icon";
import { Rich } from "./Rich";
import { SocialIcon } from "./SocialIcon";

export function bookingHref(type?: "car" | "buggy" | "package" | "transfer", item?: string | null) {
  if (!type) return "/booking";
  const q = new URLSearchParams({ type });
  if (item) q.set("item", item);
  return `/booking?${q.toString()}`;
}

/** Background photo of a hero section; without one the section stays dark. */
export function HeroPhoto({ src, alt = "", priority = true }: { src?: string; alt?: string; priority?: boolean }) {
  if (!src) return null;
  return <Image src={src} alt={alt} fill priority={priority} sizes="100vw" unoptimized={/^https?:/i.test(src)} className="-z-20 object-cover" />;
}

/** Full-width dark hero with a background photo. */
export function PageHero({
  image,
  imageAlt,
  eyebrow,
  title,
  titleAccent,
  text,
  children,
  align = "center",
  size = "lg",
  priority = true,
}: {
  image?: string;
  imageAlt?: string;
  eyebrow?: string;
  title: string;
  titleAccent?: string;
  text?: string;
  children?: React.ReactNode;
  align?: "center" | "start";
  size?: "sm" | "md" | "lg" | "full";
  priority?: boolean;
}) {
  return (
    <section
      className={cn(
        "relative isolate flex items-center overflow-hidden bg-primary text-white",
        size === "full" ? "min-h-[calc(100svh-var(--header-h))]" : size === "lg" ? "min-h-[540px] sm:min-h-[620px] md:min-h-[78vh]" : size === "sm" ? "min-h-[260px] md:min-h-[400px]" : "min-h-[380px] sm:min-h-[460px] md:min-h-[540px]",
      )}
    >
      <HeroPhoto src={image} alt={imageAlt} priority={priority} />
      <div className="absolute inset-0 -z-10 bg-gradient-hero" />
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_50%_30%,hsl(var(--gold)/0.12),transparent_60%)]" />
      <div className={cn("container relative py-14 sm:py-20 md:py-24", align === "center" ? "text-center" : "text-start")}>
        <div className={cn("animate-fade-up", align === "center" ? "mx-auto max-w-4xl" : "max-w-3xl")}>
          {eyebrow && <span className="eyebrow-dark mb-5 sm:mb-6">{eyebrow}</span>}
          <h1 className="font-display text-[2.35rem] font-bold leading-[1.06] sm:text-5xl md:text-6xl lg:text-7xl">
            <Rich text={title} />
            {titleAccent && (
              <>
                {" "}
                <span className="text-gradient-gold block">{titleAccent}</span>
              </>
            )}
          </h1>
          {text && (
            <p className={cn("mt-4 text-[0.95rem] leading-relaxed text-white/80 sm:mt-6 sm:text-base md:text-xl", align === "center" && "mx-auto max-w-2xl")}>
              <Rich text={text} accent="text-gold font-semibold" />
            </p>
          )}
          {children}
        </div>
      </div>
    </section>
  );
}

/** A grid of cards (one column on phones, two from sm). Pass the md/lg column classes. */
export function Rail({ children, className, label }: { children: React.ReactNode; className?: string; label?: string }) {
  return (
    <div className={cn("rail", className)} role={label ? "region" : undefined} aria-label={label}>
      {children}
    </div>
  );
}

export function Chips({ items, dark = true, className }: { items: { icon?: string; label: string }[]; dark?: boolean; className?: string }) {
  if (!items?.length) return null;
  return (
    <ul className={cn("flex flex-wrap justify-center gap-3", className)}>
      {items.map((c) => (
        <li
          key={c.label}
          className={cn(
            "flex items-center gap-2.5 rounded-xl border px-4 py-2.5 text-sm font-medium backdrop-blur-sm",
            dark ? "border-white/10 bg-white/5 text-white" : "border-gold/20 bg-gold/10 text-foreground",
          )}
        >
          {c.icon && <Icon name={c.icon} className="h-4 w-4 text-gold" />}
          {c.label}
        </li>
      ))}
    </ul>
  );
}

export function Stats({ items, dark = true, className, dividers = true }: { items: { value: string; label: string }[]; dark?: boolean; className?: string; dividers?: boolean }) {
  if (!items?.length) return null;
  return (
    <dl className={cn("flex flex-wrap items-center justify-center gap-x-8 gap-y-5", className)}>
      {items.map((s, i) => (
        <div key={s.label} className="flex items-center gap-8">
          {dividers && i > 0 && <span className={cn("hidden h-10 w-px md:block", dark ? "bg-white/20" : "bg-border")} aria-hidden />}
          <div className="flex flex-col-reverse text-center">
            <dt className={cn("mt-1 text-[0.7rem] font-medium uppercase tracking-[0.18em]", dark ? "text-white/60" : "text-muted-foreground")}>{s.label}</dt>
            <dd className="font-display text-3xl font-bold text-gold md:text-4xl">{s.value}</dd>
          </div>
        </div>
      ))}
    </dl>
  );
}

export function HeroButtons({
  primary,
  secondary,
  className,
}: {
  primary?: { href: string; label: string; external?: boolean };
  secondary?: { href: string; label: string; external?: boolean; icon?: "phone" | "whatsapp" };
  className?: string;
}) {
  return (
    <div className={cn("mt-10 flex flex-col justify-center gap-3 sm:flex-row sm:gap-4", className)}>
      {primary && (
        <SmartLink href={primary.href} external={primary.external} className="btn-gold group px-10 py-4 text-base">
          {primary.label}
          <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" />
        </SmartLink>
      )}
      {secondary && (
        <SmartLink href={secondary.href} external={secondary.external} className="btn-outline-gold px-10 py-4 text-base text-gold-light hover:text-white">
          {secondary.icon === "phone" && <Phone className="h-5 w-5" />}
          {secondary.icon === "whatsapp" && <SocialIcon network="WhatsApp" className="h-5 w-5" />}
          <span dir={secondary.icon === "phone" ? "ltr" : undefined}>{secondary.label}</span>
        </SmartLink>
      )}
    </div>
  );
}

export function SmartLink({ href, external, className, children, ...rest }: { href: string; external?: boolean; className?: string; children: React.ReactNode } & Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, "href">) {
  if (external || /^(https?:|tel:|mailto:)/.test(href)) {
    const blank = /^https?:/.test(href);
    return (
      <a href={href} className={className} target={blank ? "_blank" : undefined} rel={blank ? "noopener noreferrer" : undefined} {...rest}>
        {children}
      </a>
    );
  }
  return (
    <Link href={href} className={className} {...rest}>
      {children}
    </Link>
  );
}

/** Grid of icon + title + text cards ("Why choose us"). */
export function FeatureGrid({
  items,
  dark,
  columns = 4,
  variant = "card",
}: {
  items: { icon?: string; title: string; text: string }[];
  dark?: boolean;
  columns?: 3 | 4 | 6;
  variant?: "card" | "plain";
}) {
  const cols = { 3: "sm:grid-cols-2 lg:grid-cols-3", 4: "sm:grid-cols-2 lg:grid-cols-4", 6: "grid-cols-2 sm:grid-cols-3 lg:grid-cols-6" }[columns];
  return (
    <ul className={cn("grid gap-4 md:gap-6", cols)}>
      {items.map((it) => (
        <li
          key={it.title}
          className={cn(
            "group rounded-3xl p-6 transition-all duration-500 md:p-7",
            variant === "plain" ? "text-center" : dark ? "border border-white/10 bg-white/5 hover:border-gold/40" : "border border-border bg-card shadow-card hover:-translate-y-1 hover:shadow-elegant",
          )}
        >
          <span className={cn("mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-gold/15 text-gold transition group-hover:bg-gold group-hover:text-ink", variant === "plain" && "mx-auto")}>
            <Icon name={it.icon} className="h-6 w-6" />
          </span>
          <h3 className={cn("font-display text-xl font-semibold", dark ? "text-white" : "text-foreground")}>{it.title}</h3>
          <p className={cn("mt-2 text-sm leading-relaxed", dark ? "text-white/60" : "text-muted-foreground")}>{it.text}</p>
        </li>
      ))}
    </ul>
  );
}

/** Dark closing band with a call to action. */
export function CtaBand({
  eyebrow,
  title,
  text,
  image,
  children,
}: {
  eyebrow?: string;
  title: string;
  text?: string;
  image?: string;
  children?: React.ReactNode;
}) {
  return (
    <section className="relative isolate overflow-hidden bg-primary py-20 text-white md:py-28">
      {image && <Image src={image} alt="" fill sizes="100vw" className="-z-20 object-cover opacity-40" />}
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_50%_0%,hsl(var(--gold)/0.18),transparent_60%)]" />
      <div className="container text-center">
        {eyebrow && <span className="eyebrow-dark mb-6">{eyebrow}</span>}
        <h2 className="mx-auto max-w-3xl font-display text-4xl font-bold leading-tight md:text-5xl lg:text-6xl">
          <Rich text={title} />
        </h2>
        {text && <p className="mx-auto mt-5 max-w-2xl text-lg text-white/70">{text}</p>}
        {children}
      </div>
    </section>
  );
}

export function Marquee({ items, dark }: { items: string[]; dark?: boolean }) {
  if (!items?.length) return null;
  const row = [...items, ...items, ...items];
  return (
    <div className={cn("relative overflow-hidden border-y py-6", dark ? "border-white/10 bg-primary" : "border-border bg-secondary")} aria-hidden>
      <div className="flex w-max animate-marquee gap-14 whitespace-nowrap">
        {row.map((b, i) => (
          <span key={i} className={cn("font-display text-xl font-bold tracking-[0.2em] md:text-2xl", dark ? "text-white/30" : "text-foreground/25")}>
            {b}
          </span>
        ))}
      </div>
      <span className="sr-only">{items.join(", ")}</span>
    </div>
  );
}

export function Breadcrumbs({ items, dark }: { items: { name: string; href?: string }[]; dark?: boolean }) {
  const t = useTranslations("common");
  return (
    <nav aria-label={t("breadcrumb")} className="mb-6">
      <ol className={cn("flex flex-wrap items-center gap-1.5 text-sm", dark ? "text-white/60" : "text-muted-foreground")}>
        {items.map((it, i) => (
          <li key={i} className="flex items-center gap-1.5">
            {i > 0 && <ChevronRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden />}
            {it.href ? (
              <Link href={it.href} className="py-1.5 hover:text-gold">
                {it.name}
              </Link>
            ) : (
              <span aria-current="page" className={dark ? "text-white" : "text-foreground"}>
                {it.name}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function CheckList({ items, dark, className }: { items: string[]; dark?: boolean; className?: string }) {
  return (
    <ul className={cn("space-y-2.5", className)}>
      {items.map((i) => (
        <li key={i} className={cn("flex items-start gap-2.5 text-sm", dark ? "text-white/80" : "text-foreground/80")}>
          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gold/20 text-[0.65rem] font-bold text-gold-dark">✓</span>
          {i}
        </li>
      ))}
    </ul>
  );
}
