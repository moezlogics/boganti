"use client";

import { useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

type Item = { key: string; cats: string[]; price?: number | null; node: React.ReactNode };
type Sort = "recommended" | "low" | "high";

/**
 * A directory-style grid of listing cards with category tabs (and, with
 * `sortable`, a result count and a price sort). The cards are rendered on the
 * server and all of them are in the HTML, so search engines see every link.
 * One card per row on phones; `initial` cards show until "Show all" is pressed.
 */
export function ListingTabs({
  tabs,
  items,
  label,
  allLabel,
  showMoreLabel,
  initial = 12,
  sortable,
}: {
  tabs: { id: string; label: string }[];
  items: Item[];
  label: string;
  allLabel: string;
  showMoreLabel: string;
  /** Cards shown before "Show all"; 0 shows every card. */
  initial?: number;
  sortable?: boolean;
}) {
  const t = useTranslations("common");
  const [tab, setTab] = useState("all");
  const [sort, setSort] = useState<Sort>("recommended");
  const [open, setOpen] = useState(false);
  // /car-rental?category=… opens with that tab chosen (cards of categories without their own page).
  useEffect(() => {
    const wanted = new URLSearchParams(window.location.search).get("category");
    if (wanted && items.some((i) => i.cats.includes(wanted))) setTab(wanted);
  }, [items]);
  const count = (id: string) => (id === "all" ? items.length : items.filter((i) => i.cats.includes(id)).length);
  const all = [{ id: "all", label: allLabel }, ...tabs.filter((x) => count(x.id) > 0)];

  const list = useMemo(() => {
    const rows = tab === "all" ? items : items.filter((i) => i.cats.includes(tab));
    if (sort === "recommended") return rows;
    const dir = sort === "low" ? 1 : -1;
    // Listings without a price go last either way.
    return [...rows].sort((a, b) => (a.price == null ? 1 : b.price == null ? -1 : (a.price - b.price) * dir));
  }, [items, tab, sort]);
  const limit = initial > 0 && !open ? initial : Infinity;

  return (
    <>
      {all.length > 2 && (
        <div role="group" aria-label={label} className="mb-6 flex flex-wrap justify-center gap-2 md:mb-8">
          {all.map((x) => {
            const active = tab === x.id;
            return (
              <button
                key={x.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setTab(x.id);
                  setOpen(false);
                }}
                className={cn(
                  "flex items-center gap-2 rounded-full border px-3.5 py-2 text-sm font-semibold transition-colors sm:px-4 sm:py-2.5",
                  active ? "border-gold bg-gold text-ink shadow-sm" : "border-border bg-card text-foreground hover:border-gold/60",
                )}
              >
                {x.label}
                <span className={cn("rounded-full px-2 py-0.5 text-xs tabular-nums", active ? "bg-ink/10" : "bg-secondary text-muted-foreground")}>{count(x.id)}</span>
              </button>
            );
          })}
        </div>
      )}
      {sortable && (
        <div className="mb-5 flex items-center justify-between gap-3 border-b border-border pb-4">
          <p className="text-sm font-semibold text-foreground" aria-live="polite">
            {t("carsFound", { n: list.length })}
          </p>
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            <span className="hidden sm:inline">{t("sortBy")}</span>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as Sort)}
              aria-label={t("sortBy")}
              className="h-10 rounded-full border border-border bg-card px-4 text-sm font-medium text-foreground focus:border-gold focus:outline-none"
            >
              <option value="recommended">{t("sortRecommended")}</option>
              <option value="low">{t("sortPriceLow")}</option>
              <option value="high">{t("sortPriceHigh")}</option>
            </select>
          </label>
        </div>
      )}
      <div className="grid gap-5 sm:grid-cols-2 sm:gap-4 md:gap-6 lg:grid-cols-3 xl:grid-cols-4">
        {list.map((it, i) => (
          <div key={it.key} className={cn("flex flex-col [&>*]:flex-1", i >= limit && "hidden")}>
            {it.node}
          </div>
        ))}
      </div>
      {list.length > limit && (
        <div className="mt-8 flex justify-center">
          <button type="button" onClick={() => setOpen(true)} className="btn-outline-gold px-8 py-3">
            {showMoreLabel} ({list.length})
          </button>
        </div>
      )}
    </>
  );
}
