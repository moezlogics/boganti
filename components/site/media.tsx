"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, Play, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

/**
 * Which photos of a stack are in the page: the one shown, its neighbours and
 * those already seen. A listing with 30 photos must not load 30 big files at once.
 */
export function useNearby(current: number, total: number) {
  const [touched, setTouched] = useState(false);
  const seen = useRef(new Set<number>([0]));
  seen.current.add(current);
  useEffect(() => setTouched(true), []);
  // The neighbours follow once the page is up, so the first photo has the connection for itself.
  return (idx: number) => seen.current.has(idx) || (touched && total > 1 && (idx === (current + 1) % total || idx === (current - 1 + total) % total));
}

/** Cross-fading background images (first one is the LCP image). */
export function Slideshow({
  images,
  alt,
  interval = 5000,
  className,
  sizes = "100vw",
  dots,
  priority = true,
}: {
  images: string[];
  alt: string;
  interval?: number;
  className?: string;
  sizes?: string;
  dots?: boolean;
  priority?: boolean;
}) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const nearby = useNearby(i, images.length);
  useEffect(() => {
    if (images.length < 2 || paused) return;
    const id = setInterval(() => setI((v) => (v + 1) % images.length), interval);
    return () => clearInterval(id);
  }, [images.length, interval, paused]);
  return (
    <div className={cn("absolute inset-0", className)} onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      {images.map((src, idx) =>
        nearby(idx) ? (
          <Image
            key={src + idx}
            src={src}
            alt={idx === 0 ? alt : ""}
            fill
            priority={priority && idx === 0}
            loading={idx === 0 ? undefined : "lazy"}
            sizes={sizes}
            className={cn("object-cover transition-opacity duration-1000", idx === i ? "opacity-100" : "opacity-0")}
          />
        ) : null,
      )}
      {dots && images.length > 1 && (
        <div className="absolute bottom-4 start-1/2 z-10 flex -translate-x-1/2 gap-1.5 rtl:translate-x-1/2">
          {images.map((_, idx) => (
            <button
              key={idx}
              type="button"
              aria-label={`${idx + 1} / ${images.length}`}
              onClick={(e) => {
                e.preventDefault();
                setI(idx);
              }}
              className={cn("relative h-2 rounded-full transition-all before:absolute before:-inset-x-[3px] before:-inset-y-3.5 before:content-['']", idx === i ? "w-6 bg-gold" : "w-2 bg-white/60 hover:bg-white")}
            />
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * Background video over a poster image. The poster is a real <img> with
 * priority so it is the LCP element; the video starts only after load and
 * never on slow connections or when the visitor prefers reduced motion.
 */
export function VideoBackground({ src, poster, alt }: { src: string; poster: string; alt: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [play, setPlay] = useState(false);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    const slow = conn?.saveData || (conn?.effectiveType && /2g/.test(conn.effectiveType));
    if (reduce || slow) return;
    const start = () => setPlay(true);
    if (document.readyState === "complete") {
      const id = setTimeout(start, 300);
      return () => clearTimeout(id);
    }
    window.addEventListener("load", start, { once: true });
    return () => window.removeEventListener("load", start);
  }, []);
  return (
    <div className="absolute inset-0 -z-20">
      <Image src={poster} alt={alt} fill priority sizes="100vw" className="object-cover" />
      {play && (
        <video
          ref={ref}
          className={cn("absolute inset-0 h-full w-full object-cover transition-opacity duration-700", ready ? "opacity-100" : "opacity-0")}
          src={src}
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          onCanPlay={() => setReady(true)}
          aria-hidden
        />
      )}
    </div>
  );
}

/** Image gallery with thumbnails and swipe (vehicle detail, Maverick). */
export function Gallery({ images, alt, className, aspect = "aspect-[16/10]", priority }: { images: string[]; alt: string; className?: string; aspect?: string; priority?: boolean }) {
  const t = useTranslations("common");
  const [i, setI] = useState(0);
  const touch = useRef<number | null>(null);
  const n = images.length;
  const go = (d: number) => setI((v) => (v + d + n) % n);
  const nearby = useNearby(i, n);
  const strip = useRef<HTMLDivElement>(null);
  // With many photos the chosen one can be far along the row: bring its thumbnail into view.
  useEffect(() => {
    const row = strip.current;
    const el = row?.children[i] as HTMLElement | undefined;
    if (!row || !el) return;
    const a = row.getBoundingClientRect();
    const b = el.getBoundingClientRect();
    if (b.left < a.left || b.right > a.right) row.scrollBy({ left: b.left - a.left - (a.width - b.width) / 2, behavior: "smooth" });
  }, [i]);
  if (!n) return null;
  return (
    <div className={className}>
      <div
        className={cn("relative overflow-hidden rounded-3xl bg-ink", aspect)}
        onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          if (touch.current === null) return;
          const dx = e.changedTouches[0].clientX - touch.current;
          if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
          touch.current = null;
        }}
      >
        {images.map((src, idx) =>
          nearby(idx) ? (
            <Image
              key={src + idx}
              src={src}
              alt={`${alt} ${idx + 1}`}
              fill
              priority={priority && idx === 0}
              sizes="(min-width:1024px) 60vw, 100vw"
              className={cn("object-cover transition-opacity duration-500", idx === i ? "opacity-100" : "opacity-0")}
            />
          ) : null,
        )}
        {n > 1 && (
          <>
            <button type="button" aria-label={t("previous")} onClick={() => go(-1)} className="absolute start-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-sm hover:bg-black/60">
              <ChevronLeft className="h-5 w-5 rtl:rotate-180" />
            </button>
            <button type="button" aria-label={t("next")} onClick={() => go(1)} className="absolute end-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-sm hover:bg-black/60">
              <ChevronRight className="h-5 w-5 rtl:rotate-180" />
            </button>
            <span className="absolute bottom-3 end-3 rounded-full bg-black/50 px-3 py-1 text-xs text-white">
              {i + 1} / {n}
            </span>
          </>
        )}
      </div>
      {n > 1 && (
        <div ref={strip} className="no-scrollbar mt-3 flex gap-2 overflow-x-auto [contain:inline-size]">
          {images.map((src, idx) => (
            <button
              key={src + idx}
              type="button"
              onClick={() => setI(idx)}
              aria-label={`${alt} ${idx + 1}`}
              className={cn("relative h-16 w-24 shrink-0 overflow-hidden rounded-xl border-2 transition md:h-20 md:w-28", idx === i ? "border-gold" : "border-transparent opacity-70 hover:opacity-100")}
            >
              <Image src={src} alt="" fill sizes="112px" className="object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** Opens a video in a full-screen dialog. */
export function VideoButton({ src, label, text, className }: { src: string; label: string; text?: string; className?: string }) {
  const t = useTranslations("common");
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label={label} className={cn("inline-flex items-center gap-2 rounded-full bg-white/90 px-4 py-2 text-sm font-semibold text-ink shadow hover:bg-white", className)}>
        <Play className="h-4 w-4 fill-current" /> <span aria-hidden>{text ?? label}</span>
      </button>
      {open && (
        <div role="dialog" aria-modal="true" aria-label={label} className="fixed inset-0 z-[80] flex animate-fade-in items-center justify-center bg-black/90 p-4" onClick={() => setOpen(false)}>
          <button type="button" aria-label={t("closeVideo")} className="absolute end-4 top-4 rounded-full bg-white/10 p-3 text-white hover:bg-white/20">
            <X className="h-6 w-6" />
          </button>
          <video src={src} controls autoPlay playsInline className="max-h-[85vh] w-full max-w-4xl rounded-2xl" onClick={(e) => e.stopPropagation()} />
        </div>
      )}
    </>
  );
}

/** Horizontal snap carousel on phones, grid on larger screens. */
export function SnapRow({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("no-scrollbar -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:overflow-visible md:px-0", className)}>{children}</div>;
}
