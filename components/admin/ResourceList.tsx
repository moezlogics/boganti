"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Eye, EyeOff, ExternalLink, Pencil, Plus, Search, Star, TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { getResource } from "@/lib/admin/resources";
import { Thumb } from "./media-fields";
import { AdminHeader, EmptyState, ErrorBox, LoadingRows, api, errorMessage, inputClass, useApi } from "./kit";

type Row = Record<string, unknown> & { id: string };

export function ResourceList({ resource, initialFilter = {} }: { resource: string; initialFilter?: Record<string, string> }) {
  const def = getResource(resource)!;
  const { data, setData, loading, error, reload } = useApi<Row[]>(`/api/admin/r/${def.key}`);
  const [q, setQ] = useState("");
  const [filter, setFilterState] = useState<Record<string, string>>(initialFilter);
  const setFilter = (update: (f: Record<string, string>) => Record<string, string>) =>
    setFilterState((prev) => {
      const next = update(prev);
      // Keep the address in step so the filtered list can be bookmarked or linked from the menu.
      const url = new URL(window.location.href);
      for (const fl of def.filters || []) {
        if (next[fl.field]) url.searchParams.set(fl.field, next[fl.field]);
        else url.searchParams.delete(fl.field);
      }
      window.history.replaceState(null, "", url.pathname + url.search);
      return next;
    });
  const activeFilters = Object.entries(filter).filter(([, v]) => v);
  const newHref = `/admin/${def.key}/new${activeFilters.length ? "?" + new URLSearchParams(Object.fromEntries(activeFilters)).toString() : ""}`;
  const chipFilter = (def.filters || []).find((fl) => fl.options.length <= 10);
  const activeLabel = chipFilter && filter[chipFilter.field] ? chipFilter.options.find((o) => o.value === filter[chipFilter.field])?.label : null;
  const publishField = def.fields.some((f) => f.name === "isPublished") ? "isPublished" : def.fields.some((f) => f.name === "isActive") ? "isActive" : null;
  const hasFeatured = def.fields.some((f) => f.name === "featured");

  const rows = useMemo(() => {
    let list = data || [];
    const term = q.trim().toLowerCase();
    if (term) list = list.filter((r) => def.searchFields.some((f) => String(r[f] ?? "").toLowerCase().includes(term)));
    for (const fl of def.filters || []) {
      const v = filter[fl.field];
      if (v) list = list.filter((r) => (fl.array ? (r[fl.field] as string[] | undefined)?.includes(v) : r[fl.field] === v));
    }
    return list;
  }, [data, q, filter, def]);

  async function toggle(row: Row, field: string) {
    const next = !row[field];
    setData((d) => d?.map((r) => (r.id === row.id ? { ...r, [field]: next } : r)) ?? d);
    try {
      await api(`/api/admin/r/${def.key}/${row.id}`, { method: "PATCH", body: { [field]: next } });
      toast.success("Saved");
    } catch (e) {
      toast.error(errorMessage(e));
      reload();
    }
  }

  return (
    <div>
      <AdminHeader
        title={activeLabel ? `${def.label}: ${activeLabel}` : def.label}
        description={def.description}
        actions={
          <Button asChild>
            <Link href={newHref}>
              <Plus className="me-1.5 h-4 w-4" /> Add {def.singular}
            </Link>
          </Button>
        }
      />
      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${def.label.toLowerCase()}…`} className="ps-9" aria-label="Search" />
        </div>
        {(def.filters || []).filter((fl) => fl !== chipFilter).map((fl) => (
          <select key={fl.field} aria-label={fl.label} value={filter[fl.field] || ""} onChange={(e) => setFilter((f) => ({ ...f, [fl.field]: e.target.value }))} className={cn(inputClass, "h-10 sm:w-72")}>
            <option value="">All — {fl.label.toLowerCase()}</option>
            {fl.options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        ))}
      </div>

      {chipFilter && (
        <div className="no-scrollbar -mx-1 mb-4 flex gap-1.5 overflow-x-auto px-1 pb-1" role="group" aria-label={chipFilter.label}>
          {[{ value: "", label: "All" }, ...chipFilter.options].map((o) => {
            const on = (filter[chipFilter.field] || "") === o.value;
            const count = o.value ? (data || []).filter((r) => (chipFilter.array ? (r[chipFilter.field] as string[] | undefined)?.includes(o.value) : r[chipFilter.field] === o.value)).length : data?.length ?? 0;
            return (
              <button
                key={o.value || "all"}
                type="button"
                aria-pressed={on}
                onClick={() => setFilter((f) => ({ ...f, [chipFilter.field]: o.value }))}
                className={cn("shrink-0 whitespace-nowrap rounded-full border px-3 py-1.5 text-sm", on ? "border-ink bg-ink text-white" : "bg-card hover:bg-accent")}
              >
                {o.label} <span className={cn("ms-1 text-xs", on ? "text-white/70" : "text-muted-foreground")}>{count}</span>
              </button>
            );
          })}
        </div>
      )}

      {error ? (
        <ErrorBox message={error} onRetry={reload} />
      ) : loading && !data ? (
        <LoadingRows rows={6} />
      ) : rows.length === 0 ? (
        <EmptyState
          title={data?.length ? "No matches" : `No ${def.label.toLowerCase()} yet`}
          text={data?.length ? "Try another search or filter." : undefined}
          action={
            !data?.length && (
              <Button asChild>
                <Link href={newHref}>Add {def.singular}</Link>
              </Button>
            )
          }
        />
      ) : (
        <ul className="divide-y overflow-hidden rounded-xl border bg-card shadow-sm">
          {rows.map((row) => {
            const img = def.imageField ? (Array.isArray(row[def.imageField]) ? (row[def.imageField] as string[])[0] : (row[def.imageField] as string)) : null;
            const hidden = publishField ? !row[publishField] : false;
            const href = def.publicPath?.(row);
            const missing = def.checks?.(row) ?? [];
            return (
              <li key={row.id} className={cn("flex flex-wrap items-center gap-x-3 gap-y-1.5 p-3 sm:flex-nowrap sm:gap-4", hidden && "bg-muted/40")}>
                {def.imageField && (
                  <Link href={`/admin/${def.key}/${row.id}`} className="h-12 w-16 shrink-0 overflow-hidden rounded-md border bg-muted" tabIndex={-1} aria-hidden>
                    {img ? <Thumb src={img} /> : null}
                  </Link>
                )}
                <div className="min-w-0 flex-1">
                  <Link href={`/admin/${def.key}/${row.id}`} className="line-clamp-2 font-medium hover:underline sm:line-clamp-1">
                    {String(row[def.titleField] || "(untitled)")}
                  </Link>
                  <p className="truncate text-xs text-muted-foreground">
                    {hidden && <span className="font-medium sm:hidden">Hidden · </span>}
                    {def.subtitle?.(row)}
                  </p>
                  {missing.length > 0 && (
                    <p className="mt-0.5 flex items-start gap-1 text-xs text-amber-700">
                      <TriangleAlert className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden /> {missing.join(" ")}
                    </p>
                  )}
                </div>
                {/* On phones the buttons get their own row, so the name is not cut to a few letters. */}
                <div className="flex w-full shrink-0 items-center justify-end gap-1 sm:w-auto">
                  {hidden && <span className="hidden rounded bg-muted px-2 py-0.5 text-xs text-muted-foreground sm:inline">Hidden</span>}
                  {hasFeatured && (
                    <Button type="button" size="icon" variant="ghost" onClick={() => toggle(row, "featured")} aria-label={row.featured ? "Remove featured" : "Mark featured"} title="Featured">
                      <Star className={cn("h-4 w-4", row.featured ? "fill-gold text-gold" : "text-muted-foreground")} />
                    </Button>
                  )}
                  {publishField && (
                    <Button type="button" size="icon" variant="ghost" onClick={() => toggle(row, publishField)} aria-label={hidden ? "Show on website" : "Hide from website"} title={hidden ? "Hidden — click to show" : "Visible — click to hide"}>
                      {hidden ? <EyeOff className="h-4 w-4 text-muted-foreground" /> : <Eye className="h-4 w-4" />}
                    </Button>
                  )}
                  {href && !hidden && (
                    <Button asChild size="icon" variant="ghost" title="View on website">
                      <a href={href} target="_blank" rel="noopener" aria-label="View on website">
                        <ExternalLink className="h-4 w-4" />
                      </a>
                    </Button>
                  )}
                  <Button asChild size="sm" variant="outline">
                    <Link href={`/admin/${def.key}/${row.id}`}>
                      <Pencil className="me-1.5 h-3.5 w-3.5" /> Edit
                    </Link>
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {data && <p className="mt-3 text-xs text-muted-foreground">{rows.length === data.length ? `${data.length} in total` : `${rows.length} of ${data.length}`}</p>}
    </div>
  );
}
