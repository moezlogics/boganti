"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { ArrowRight, Check, Gauge, Timer, Zap } from "lucide-react";
import { cn, money } from "@/lib/utils";
import { SocialIcon } from "./SocialIcon";

export type CollectionCar = {
  slug: string;
  name: string;
  typeLabel: string | null;
  brand: string | null;
  images: string[];
  horsepower: number | null;
  engine: string | null;
  topSpeed: string | null;
  acceleration: string | null;
  pricePerDay: number | null;
  pricePerHour: number | null;
  features: string[];
  /** wa.me link, or null when this car hides the WhatsApp button. */
  whatsapp?: string | null;
};

/** "Choose Your Beast": pick a car from the list, see it on the right. */
export function LuxuryCollection({ cars, selectedLabel }: { cars: CollectionCar[]; selectedLabel: string }) {
  const t = useTranslations("common");
  const tv = useTranslations("vehicle");
  const [active, setActive] = useState(0);
  const [img, setImg] = useState(0);
  const car = cars[active];
  if (!car) return null;
  // A car can have dozens of photos on its own page; this card shows the first eight, and loads only the next one ahead.
  const photos = car.images.slice(0, 8);
  const select = (i: number) => {
    setActive(i);
    setImg(0);
  };
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-10">
      <ul className="no-scrollbar -mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 lg:mx-0 lg:block lg:space-y-3 lg:overflow-visible lg:px-0" role="tablist" aria-label={selectedLabel}>
        {cars.map((c, i) => (
          <li key={c.slug} className="w-[78%] shrink-0 snap-start sm:w-[45%] lg:w-auto">
            <button
              type="button"
              role="tab"
              aria-selected={i === active}
              onClick={() => select(i)}
              className={cn(
                "flex w-full items-center gap-3 rounded-2xl border p-3 sm:gap-4 text-start transition-all",
                i === active ? "border-gold bg-gold/10 shadow-luxury" : "border-white/10 bg-white/5 hover:border-gold/40",
              )}
            >
              <span className="relative h-16 w-20 shrink-0 sm:w-24 overflow-hidden rounded-xl">
                <Image src={c.images[0]} alt="" fill sizes="96px" className="object-cover" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="line-clamp-2 text-[15px] font-semibold leading-snug text-white sm:text-base">{c.name}</span>
                <span className="block text-xs text-white/60">{c.typeLabel}</span>
                <span className="mt-1 block font-display text-sm font-bold text-gold">
                  AED {money(c.pricePerDay)}
                  <span className="font-sans text-xs font-normal text-white/50">{t("perDay")}</span>
                </span>
              </span>
              {i === active && <span className="hidden rounded-full bg-gold px-2 py-0.5 text-[0.7rem] font-bold text-ink lg:block">{selectedLabel}</span>}
            </button>
          </li>
        ))}
      </ul>

      <div className="overflow-hidden rounded-3xl border border-white/10 bg-white/5" role="tabpanel" aria-live="polite">
        <div className="relative aspect-[16/10]">
          {photos.map((src, i) => i > img + 1 ? null : (
            <Image
              key={car.slug + src + i}
              src={src}
              alt={`${car.name} ${i + 1}`}
              fill
              sizes="(min-width:1024px) 55vw, 100vw"
              className={cn("object-cover transition-opacity duration-500", i === img ? "opacity-100" : "opacity-0")}
            />
          ))}
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
          <div className="absolute bottom-4 start-4 end-4 flex items-end justify-between gap-3">
            <div>
              <p className="text-sm text-gold-light">{car.brand}</p>
              <h3 className="font-display text-2xl font-bold text-white md:text-3xl">{car.name}</h3>
            </div>
            {photos.length > 1 && (
              <div className="flex gap-1.5">
                {photos.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    aria-label={`${car.name} ${i + 1}`}
                    onClick={() => setImg(i)}
                    className={cn("relative h-2 rounded-full transition-all before:absolute before:-inset-x-[3px] before:-inset-y-3.5 before:content-['']", i === img ? "w-6 bg-gold" : "w-2 bg-white/60")}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
        <div className="p-6 md:p-8">
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { icon: Zap, label: t("power"), value: car.horsepower ? `${car.horsepower} HP` : null },
              { icon: Gauge, label: t("topSpeed"), value: car.topSpeed },
              { icon: Timer, label: t("acceleration"), value: car.acceleration },
              { icon: Zap, label: tv("engine"), value: car.engine },
            ]
              .filter((s) => s.value)
              .map((s) => (
                <div key={s.label} className="flex flex-col-reverse rounded-2xl bg-white/5 p-3 text-center">
                  <dt className="text-[0.7rem] uppercase tracking-wider text-white/50">{s.label}</dt>
                  <dd className="font-display text-lg font-bold text-white">{s.value}</dd>
                </div>
              ))}
          </dl>
          <ul className="mt-5 grid grid-cols-2 gap-2 text-sm text-white/80">
            {car.features.slice(0, 6).map((f) => (
              <li key={f} className="flex items-center gap-2">
                <Check className="h-4 w-4 shrink-0 text-gold" /> {f}
              </li>
            ))}
          </ul>
          <div className="mt-6 flex flex-col gap-4 border-t border-white/10 pt-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-display text-3xl font-bold text-gold">
                <span className="text-base">AED </span>
                {money(car.pricePerDay)}
                <span className="font-sans text-sm font-normal text-white/50">{t("perDay")}</span>
              </p>
              {car.pricePerHour ? (
                <p className="text-sm text-white/50">
                  AED {money(car.pricePerHour)}
                  {t("perHour")}
                </p>
              ) : null}
            </div>
            <div className="flex gap-2">
              {car.whatsapp && (
                <a
                  href={car.whatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${t("whatsapp")}: ${car.name}`}
                  className="btn-whatsapp w-12 shrink-0 px-0 py-3"
                >
                  <SocialIcon network="WhatsApp" className="h-5 w-5" />
                </a>
              )}
              <Link href={`/vehicle/${car.slug}`} className="btn-outline-gold px-5 py-3 text-white">
                {t("viewDetails")}
              </Link>
              <Link href={`/booking?type=car&item=${car.slug}`} className="btn-gold px-5 py-3">
                {t("bookNow")} <ArrowRight className="h-4 w-4 rtl:rotate-180" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
