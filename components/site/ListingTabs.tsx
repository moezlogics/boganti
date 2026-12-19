"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

type Item = { key: string; cats: string[]; node: React.ReactNode };

/**
 * Category tabs over a list of listing cards. The cards are rendered on the
 * server and all of them are in the HTML (search engines see every link).
 * Phones get a swipeable row with every card; wider screens get a grid that
 * shows `initial` cards until "Show all" is pressed.
 */
export function ListingTabs({
  tabs,
  items,
  label,
  allLabel,
  showMoreLabel,
  initial = 8,
}: {
  tabs: { id: string; label: string }[];
  items: Item[];
  label: string;
  allLabel: string;
  showMoreLabel: string;
  initial?: number;
}) {
  const [tab, setTab] = useState("all");
  const [open, setOpen] = useState(false);
  const count = (id: string) => (id === "all" ? items.length : items.filter((i) => i.cats.includes(id)).length);
  const list = tab === "all" ? items : items.filter((i) => i.cats.includes(tab));
  const all = [{ id: "all", label: allLabel }, ...tabs.filter((t) => count(t.id) > 0)];

  return (
    <>
      {all.length > 2 && (
        <div role="group" aria-label={label} className="no-scrollbar -mx-4 mb-8 flex gap-2 overflow-x-auto px-4 pb-1 sm:-mx-6 sm:px-6 md:mx-0 md:flex-wrap md:justify-center md:px-0">
          {all.map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setTab(t.id);
                  setOpen(false);
                }}
                className={cn(
                  "flex shrink-0 items-center gap-2 rounded-full border px-4 py-2.5 text-sm font-semibold transition-colors",
                  active ? "border-gold bg-gold text-ink shadow-sm" : "border-border bg-card text-foreground hover:border-gold/60",
                )}
              >
                {t.label}
                <span className={cn("rounded-full px-2 py-0.5 text-xs tabular-nums", active ? "bg-ink/10" : "bg-secondary text-muted-foreground")}>{count(t.id)}</span>
              </button>
            );
          })}
        </div>
      )}
      <div className="rail md:grid-cols-2 md:gap-6 lg:grid-cols-3 xl:grid-cols-4">
        {list.map((it, i) => (
          <div key={it.key} className={cn(!open && i >= initial && "md:hidden")}>
            {it.node}
          </div>
        ))}
      </div>
      {!open && list.length > initial && (
        <div className="mt-8 hidden justify-center md:flex">
          <button type="button" onClick={() => setOpen(true)} className="btn-outline-gold px-8 py-3">
            {showMoreLabel} ({list.length})
          </button>
        </div>
      )}
    </>
  );
}
