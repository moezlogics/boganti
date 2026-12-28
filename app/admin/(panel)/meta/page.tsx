"use client";

import { useState } from "react";
import { ChevronDown, Loader2, Plus, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { AdminHeader, ErrorBox, Field, LoadingRows, Toggle, api, errorMessage, useApi } from "@/components/admin/kit";
import { ImageField } from "@/components/admin/media-fields";
import { useUploadsRunning } from "@/components/admin/uploads";
import { useUnsaved } from "@/components/admin/use-unsaved";

type Meta = { /** Just added here, not saved yet. */ fresh?: boolean; path: string; title: string; description: string; keywords: string; ogImage: string | null; noindex: boolean; translations: { ar?: { title?: string; description?: string; keywords?: string } } };

function Counter({ value, max }: { value: string; max: number }) {
  const n = value.length;
  return <span className={cn("tabular-nums", n > max ? "text-red-600" : n > max * 0.9 ? "text-amber-600" : "text-muted-foreground")}>{n}/{max}</span>;
}

function MetaRow({ row, onSaved, onDeleted }: { row: Meta; onSaved: (m: Meta) => void; onDeleted: () => void }) {
  const [open, setOpen] = useState(!!row.fresh);
  const [v, setV] = useState(row);
  const [ar, setAr] = useState(row.translations?.ar || {});
  const [busy, setBusy] = useState(false);
  const uploading = useUploadsRunning() > 0;
  const dirty = JSON.stringify([v.title, v.description, v.keywords, v.ogImage || null, v.noindex, ar]) !== JSON.stringify([row.title, row.description, row.keywords, row.ogImage || null, row.noindex, row.translations?.ar || {}]);
  useUnsaved(dirty);
  const site = typeof window !== "undefined" ? window.location.host : "boganti.com";

  async function save() {
    setBusy(true);
    try {
      const saved = await api<Meta>("/api/admin/meta", { method: "PUT", body: { ...v, ogImage: v.ogImage || null, ar } });
      setV(saved);
      setAr(saved.translations?.ar || {});
      onSaved(saved);
      toast.success("Saved");
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <li className="rounded-xl border bg-card shadow-sm">
      <button type="button" onClick={() => setOpen((o) => !o)} className="flex w-full items-center gap-3 p-4 text-start" aria-expanded={open}>
        <span className="min-w-0 flex-1">
          <span className="block font-mono text-xs text-muted-foreground">{row.path}</span>
          <span className={cn("block truncate font-medium", !row.title && "text-muted-foreground")}>{row.title || "Built-in title"}</span>
        </span>
        {dirty && <span className="shrink-0 text-xs text-amber-700">Unsaved</span>}
        {row.noindex && <span className="rounded bg-red-100 px-2 py-0.5 text-xs text-red-700">Hidden from Google</span>}
        <ChevronDown className={cn("h-4 w-4 transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div className="space-y-4 border-t p-4">
          <div className="rounded-lg border bg-background p-3">
            <p className="text-xs text-muted-foreground">Google preview</p>
            <p className="mt-1 truncate text-xs text-emerald-700">
              {site}
              {v.path === "/" ? "" : v.path}
            </p>
            <p className="truncate text-lg text-[#1a0dab]">{v.title || "(empty: the page keeps its built-in title)"}</p>
            <p className="line-clamp-2 text-sm text-muted-foreground">{v.description}</p>
          </div>
          <Field label="Title" hint={<Counter value={v.title} max={60} />}>
            <Input value={v.title} onChange={(e) => setV({ ...v, title: e.target.value })} />
          </Field>
          <Field label="Description" hint={<Counter value={v.description} max={160} />}>
            <Textarea rows={3} value={v.description} onChange={(e) => setV({ ...v, description: e.target.value })} />
          </Field>
          <Field label="Keywords (optional, comma separated)">
            <Input value={v.keywords} onChange={(e) => setV({ ...v, keywords: e.target.value })} />
          </Field>
          <Field label="Share image (optional, 1200×630)">
            <ImageField value={v.ogImage || ""} onChange={(url) => setV({ ...v, ogImage: url })} />
          </Field>
          <Toggle checked={v.noindex} onChange={(c) => setV({ ...v, noindex: c })} label="Hide this page from Google (noindex)" hint="Only for pages that should not appear in search results." />
          <div className="space-y-3 rounded-lg border bg-muted/30 p-3">
            <p className="text-sm font-semibold">Arabic</p>
            <Field label="Title (Arabic)" hint={<Counter value={ar.title || ""} max={60} />}>
              <Input dir="rtl" value={ar.title || ""} placeholder={v.title} onChange={(e) => setAr({ ...ar, title: e.target.value })} />
            </Field>
            <Field label="Description (Arabic)" hint={<Counter value={ar.description || ""} max={160} />}>
              <Textarea dir="rtl" rows={3} value={ar.description || ""} placeholder={v.description} onChange={(e) => setAr({ ...ar, description: e.target.value })} />
            </Field>
          </div>
          <div className="flex justify-between">
            <Button
              type="button"
              variant="ghost"
              className="text-red-600"
              onClick={async () => {
                if (row.fresh) return onDeleted();
                if (!window.confirm("Remove this custom title? The page falls back to its built-in title.")) return;
                try {
                  await api(`/api/admin/meta?path=${encodeURIComponent(row.path)}`, { method: "DELETE" });
                  onDeleted();
                  toast.success("Removed");
                } catch (e) {
                  toast.error(errorMessage(e));
                }
              }}
            >
              <Trash2 className="me-1.5 h-4 w-4" /> Remove
            </Button>
            <Button type="button" onClick={save} disabled={busy || uploading}>
              {busy ? <Loader2 className="me-1.5 h-4 w-4 animate-spin" /> : <Save className="me-1.5 h-4 w-4" />} Save
            </Button>
          </div>
        </div>
      )}
    </li>
  );
}

export default function MetaPage() {
  const { data, setData, loading, error, reload } = useApi<Meta[]>("/api/admin/meta");
  const [newPath, setNewPath] = useState("");
  return (
    <div>
      <AdminHeader title="Page titles (Google)" description="The title and description Google and social apps show for each page. Keep titles under 60 characters and descriptions under 160. Vehicles and blog articles have their own SEO fields." />
      <form
        className="mb-4 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          // A full link pasted from the address bar works too.
          const p = newPath.trim().replace(/^https?:\/\/[^/]+/i, "").split(/[?#]/)[0].replace(/(.)\/+$/, "$1") || "/";
          if (!p.startsWith("/")) return toast.error("The path must start with /");
          if (data?.some((m) => m.path === p)) return toast.error("That path is already in the list");
          setData([{ fresh: true, path: p, title: "", description: "", keywords: "", ogImage: null, noindex: false, translations: {} }, ...(data || [])]);
          setNewPath("");
        }}
      >
        <Input value={newPath} onChange={(e) => setNewPath(e.target.value)} placeholder="/vehicle/mercedes-g63" aria-label="Path of another page" className="max-w-sm" />
        <Button type="submit" variant="outline">
          <Plus className="me-1.5 h-4 w-4" /> Add page
        </Button>
      </form>
      {error ? (
        <ErrorBox message={error} onRetry={reload} />
      ) : loading && !data ? (
        <LoadingRows rows={8} />
      ) : (
        <ul className="space-y-2">
          {data?.map((m) => (
            <MetaRow key={m.path} row={m} onSaved={(saved) => setData((d) => (d || []).map((x) => (x.path === saved.path ? saved : x)))} onDeleted={() => setData((d) => (d || []).filter((x) => x.path !== m.path))} />
          ))}
        </ul>
      )}
    </div>
  );
}
