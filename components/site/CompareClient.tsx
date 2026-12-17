"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Check, GitCompareArrows, Minus, X } from "lucide-react";
import { money } from "@/lib/utils";

export type CompareCar = {
  slug: string;
  name: string;
  typeLabel: string | null;
  image: string | null;
  pricePerDay: number | null;
  pricePerHour: number | null;
  horsepower: number | null;
  topSpeed: string | null;
  acceleration: string | null;
  engine: string | null;
  seats: number | null;
  bags: number | null;
  transmission: string | null;
  fuelType: string | null;
  year: number | null;
  features: string[];
};

const MAX = 4;

export function CompareClient({ cars, initial }: { cars: CompareCar[]; initial: string[] }) {
  const t = useTranslations("compare");
  const tc = useTranslations("common");
  const tv = useTranslations("vehicle");
  const [ids, setIds] = useState<string[]>(() => initial.filter((s) => cars.some((c) => c.slug === s)).slice(0, MAX));

  useEffect(() => {
    const url = new URL(window.location.href);
    if (ids.length) url.searchParams.set("ids", ids.join(","));
    else url.searchParams.delete("ids");
    window.history.replaceState(null, "", url.pathname + url.search);
  }, [ids]);

  const chosen = ids.map((s) => cars.find((c) => c.slug === s)!).filter(Boolean);
  const left = cars.filter((c) => !ids.includes(c.slug));
  const allFeatures = [...new Set(chosen.flatMap((c) => c.features))];

  type Row = { label: string; get: (c: CompareCar) => string | null };
  const allRows: Row[] = [
    { label: tc("day"), get: (c) => (c.pricePerDay ? `AED ${money(c.pricePerDay)}` : null) },
    { label: tc("hour"), get: (c) => (c.pricePerHour ? `AED ${money(c.pricePerHour)}` : null) },
    { label: tc("power"), get: (c) => (c.horsepower ? `${c.horsepower} HP` : null) },
    { label: tc("topSpeed"), get: (c) => c.topSpeed },
    { label: tc("acceleration"), get: (c) => c.acceleration },
    { label: tv("engine"), get: (c) => c.engine },
    { label: tc("seats"), get: (c) => (c.seats ? String(c.seats) : null) },
    { label: tv("bags"), get: (c) => (c.bags ? String(c.bags) : null) },
    { label: tv("transmission"), get: (c) => c.transmission },
    { label: tv("fuelType"), get: (c) => c.fuelType },
    { label: tv("modelYear"), get: (c) => (c.year ? String(c.year) : null) },
  ];
  const rows = allRows.filter((r) => chosen.some((c) => r.get(c)));

  return (
    <div>
      <div className="rounded-3xl border border-border bg-card p-5 shadow-card md:p-7">
        <h2 className="font-display text-xl font-semibold">
          {t("selectTitle")} <span className="text-sm font-normal text-muted-foreground">({chosen.length}/{MAX})</span>
        </h2>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
          <label htmlFor="cmp-add" className="sr-only">
            {t("add")}
          </label>
          <select
            id="cmp-add"
            value=""
            disabled={chosen.length >= MAX}
            onChange={(e) => e.target.value && setIds((x) => [...x, e.target.value].slice(0, MAX))}
            className="h-12 w-full rounded-xl border border-input bg-background px-4 outline-none focus:border-gold focus:ring-2 focus:ring-gold/25 disabled:opacity-50 sm:max-w-md"
          >
            <option value="">{t("add")}</option>
            {left.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
                {c.pricePerDay ? ` — AED ${money(c.pricePerDay)}${tc("perDay")}` : ""}
              </option>
            ))}
          </select>
          {chosen.length > 0 && (
            <ul className="flex flex-wrap gap-2">
              {chosen.map((c) => (
                <li key={c.slug}>
                  <button type="button" onClick={() => setIds((x) => x.filter((s) => s !== c.slug))} className="flex items-center gap-1.5 rounded-full bg-gold/15 px-3 py-1.5 text-sm font-medium hover:bg-gold/25">
                    {c.name} <X className="h-3.5 w-3.5" aria-label={t("remove")} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {chosen.length < 2 ? (
        <div className="mt-8 rounded-3xl border border-dashed border-gold/40 bg-gold/5 p-10 text-center">
          <GitCompareArrows className="mx-auto h-12 w-12 text-gold" />
          <h2 className="mt-4 font-display text-2xl font-bold">{t("emptyTitle")}</h2>
          <p className="mx-auto mt-2 max-w-md text-muted-foreground">{t("emptyText")}</p>
          <Link href="/car-rental" className="btn-gold mt-6 px-7 py-3">
            {t("browse")}
          </Link>
        </div>
      ) : (
        <div className="mt-8 overflow-x-auto rounded-3xl border border-border bg-card shadow-card">
          <table className="w-full min-w-[640px] border-collapse text-sm">
            <thead>
              <tr>
                <th scope="col" className="w-40 p-4 text-start align-bottom text-xs uppercase tracking-wider text-muted-foreground">
                  {t("specification")}
                </th>
                {chosen.map((c) => (
                  <th key={c.slug} scope="col" className="p-4 text-start align-top font-normal">
                    <div className="relative aspect-[4/3] overflow-hidden rounded-2xl">
                      {c.image && <Image src={c.image} alt={c.name} fill sizes="240px" className="object-cover" />}
                      <button type="button" onClick={() => setIds((x) => x.filter((s) => s !== c.slug))} className="absolute end-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black" aria-label={`${t("remove")} ${c.name}`}>
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                    <p className="mt-3 font-display text-lg font-semibold">{c.name}</p>
                    <p className="text-xs text-muted-foreground">{c.typeLabel}</p>
                    <Link href={`/booking?type=car&item=${c.slug}`} className="btn-gold mt-3 px-4 py-2 text-xs">
                      {tc("bookNow")}
                    </Link>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.label} className="border-t border-border even:bg-secondary/40">
                  <th scope="row" className="p-4 text-start font-medium text-muted-foreground">
                    {r.label}
                  </th>
                  {chosen.map((c) => (
                    <td key={c.slug} className="p-4 font-semibold">
                      {r.get(c) ?? <Minus className="h-4 w-4 text-muted-foreground" />}
                    </td>
                  ))}
                </tr>
              ))}
              {allFeatures.map((f) => (
                <tr key={f} className="border-t border-border even:bg-secondary/40">
                  <th scope="row" className="p-4 text-start font-medium text-muted-foreground">
                    {f}
                  </th>
                  {chosen.map((c) => (
                    <td key={c.slug} className="p-4">
                      {c.features.includes(f) ? <Check className="h-5 w-5 text-gold" aria-label="✓" /> : <Minus className="h-4 w-4 text-muted-foreground" aria-label="—" />}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
