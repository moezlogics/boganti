"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ExternalLink, Loader2, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { blankItem, getResource, translatableFields, type FieldDef } from "@/lib/admin/resources";
import type { FieldType as TFieldType } from "@/lib/browser-translator";
import { AdminHeader, ErrorBox, Field, ImageField, ImagesField, LoadingRows, StringsField, Toggle, VideoField, api, errorMessage, inputClass } from "./kit";
import { RTE } from "./RTE";
import { AutoTranslateButton } from "./AutoTranslate";

type Values = Record<string, unknown>;
type Category = { id: string; name: string; slug: string };

function toDateInput(v: unknown) {
  if (!v) return "";
  const d = new Date(String(v));
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function translateType(f: FieldDef): TFieldType {
  return f.type === "richtext" ? "html" : f.type === "strings" ? "list" : f.type === "textarea" ? "textarea" : "text";
}

export function ResourceForm({ resource, id, presets }: { resource: string; id: string; presets?: Record<string, unknown> }) {
  const def = getResource(resource)!;
  const router = useRouter();
  const isNew = id === "new";
  const [values, setValues] = useState<Values | null>(isNew ? { ...blankItem(def), ...presets } : null);
  const [ar, setAr] = useState<Values>({});
  const [tab, setTab] = useState<"en" | "ar">("en");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const trFields = useMemo(() => translatableFields(def), [def]);
  const needsCategories = def.fields.some((f) => f.type === "categories");

  useEffect(() => {
    if (isNew) return;
    api<Values & { translations?: { ar?: Values }; categories?: Category[] }>(`/api/admin/r/${def.key}/${id}`)
      .then((row) => {
        const v: Values = { ...row };
        if (needsCategories) v.categories = (row.categories || []).map((c) => c.id);
        setValues(v);
        setAr((row.translations?.ar as Values) || {});
      })
      .catch((e) => setLoadError(errorMessage(e)));
  }, [def.key, id, isNew, needsCategories]);

  useEffect(() => {
    if (needsCategories) api<Category[]>("/api/admin/r/categories").then(setCategories).catch(() => undefined);
  }, [needsCategories]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const set = (name: string, v: unknown) => {
    setValues((prev) => ({ ...(prev || {}), [name]: v }));
    setDirty(true);
  };
  const setArField = (name: string, v: unknown) => {
    setAr((prev) => ({ ...prev, [name]: v }));
    setDirty(true);
  };

  async function save(e?: React.FormEvent) {
    e?.preventDefault();
    if (!values) return;
    setSaving(true);
    try {
      const body = { ...values, ...(def.kind ? { ar } : {}) };
      const row = await api<{ id: string }>(isNew ? `/api/admin/r/${def.key}` : `/api/admin/r/${def.key}/${id}`, { method: isNew ? "POST" : "PUT", body });
      setDirty(false);
      toast.success(isNew ? `${def.singular[0].toUpperCase()}${def.singular.slice(1)} created` : "Saved");
      if (isNew) router.replace(`/admin/${def.key}/${row.id}`);
      else setValues((v) => ({ ...v, ...(row as Values), categories: v?.categories }));
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!window.confirm(`Delete this ${def.singular}? This cannot be undone.`)) return;
    try {
      await api(`/api/admin/r/${def.key}/${id}`, { method: "DELETE" });
      setDirty(false);
      toast.success("Deleted");
      router.replace(`/admin/${def.key}`);
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  if (loadError) return <ErrorBox message={loadError} />;
  if (!values) return <LoadingRows rows={8} />;

  const title = isNew ? `New ${def.singular}` : String(values[def.titleField] || def.singular);
  const publicHref = !isNew && def.publicPath ? def.publicPath(values) : null;

  const renderField = (f: FieldDef) => {
    const fid = `f-${f.name}`;
    const v = values[f.name];
    let control: React.ReactNode;
    switch (f.type) {
      case "text":
      case "slug":
        control = <Input id={fid} value={String(v ?? "")} onChange={(e) => set(f.name, e.target.value)} placeholder={f.type === "slug" ? "created from the name" : undefined} />;
        break;
      case "textarea":
        control = <Textarea id={fid} rows={4} value={String(v ?? "")} onChange={(e) => set(f.name, e.target.value)} />;
        break;
      case "richtext":
        control = <RTE id={fid} value={String(v ?? "")} onChange={(html) => set(f.name, html)} />;
        break;
      case "number":
      case "float":
        control = (
          <Input
            id={fid}
            type="number"
            inputMode={f.type === "float" ? "decimal" : "numeric"}
            step={f.type === "float" ? "0.1" : "1"}
            min={f.min}
            max={f.max}
            value={v === null || v === undefined ? "" : String(v)}
            onChange={(e) => set(f.name, e.target.value === "" ? null : Number(e.target.value))}
          />
        );
        break;
      case "boolean":
        return <Toggle key={f.name} id={fid} checked={!!v} onChange={(c) => set(f.name, c)} label={f.label} hint={f.hint} />;
      case "image":
        control = <ImageField id={fid} value={String(v ?? "")} onChange={(url) => set(f.name, url)} />;
        break;
      case "images":
        control = <ImagesField value={(v as string[]) || []} onChange={(list) => set(f.name, list)} />;
        break;
      case "video":
        control = <VideoField id={fid} value={String(v ?? "")} onChange={(url) => set(f.name, url)} />;
        break;
      case "strings":
        control = <StringsField value={(v as string[]) || []} onChange={(list) => set(f.name, list)} />;
        break;
      case "select":
        control = (
          <select id={fid} value={String(v ?? "")} onChange={(e) => set(f.name, e.target.value)} className={cn(inputClass, "h-10")}>
            <option value="">{f.emptyLabel ?? "—"}</option>
            {f.options?.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        );
        break;
      case "multiselect": {
        const list = (v as string[]) || [];
        control = (
          <div className="grid gap-2 sm:grid-cols-2">
            {f.options?.map((o) => (
              <Toggle key={o.value} checked={list.includes(o.value)} onChange={(c) => set(f.name, c ? [...list, o.value] : list.filter((x) => x !== o.value))} label={o.label} />
            ))}
          </div>
        );
        break;
      }
      case "categories": {
        const list = (v as string[]) || [];
        control = (
          <div className="grid gap-2 sm:grid-cols-2">
            {categories.map((c) => (
              <Toggle key={c.id} checked={list.includes(c.id)} onChange={(on) => set(f.name, on ? [...list, c.id] : list.filter((x) => x !== c.id))} label={c.name} />
            ))}
          </div>
        );
        break;
      }
      case "datetime":
        control = <Input id={fid} type="datetime-local" value={toDateInput(v)} onChange={(e) => set(f.name, e.target.value ? new Date(e.target.value).toISOString() : null)} />;
        break;
    }
    return (
      <Field key={f.name} label={f.label} hint={f.hint} htmlFor={fid} required={f.required} className={f.wide || ["images", "richtext", "multiselect", "categories", "strings"].includes(f.type) ? "sm:col-span-2" : undefined}>
        {control}
      </Field>
    );
  };

  // Group fields into sections, keeping their order.
  const sections: { title: string; fields: FieldDef[] }[] = [];
  for (const f of def.fields) {
    if (f.section || !sections.length) sections.push({ title: f.section || "", fields: [] });
    sections[sections.length - 1].fields.push(f);
  }

  return (
    <form onSubmit={save} className="pb-24">
      <Link href={`/admin/${def.key}`} className="mb-3 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> {def.label}
      </Link>
      <AdminHeader
        title={title}
        actions={
          <>
            {publicHref && (
              <Button asChild variant="outline" size="sm">
                <a href={publicHref} target="_blank" rel="noopener">
                  <ExternalLink className="me-1.5 h-4 w-4" /> View on website
                </a>
              </Button>
            )}
            {!isNew && (
              <Button type="button" variant="outline" size="sm" className="text-red-600 hover:text-red-700" onClick={remove}>
                <Trash2 className="me-1.5 h-4 w-4" /> Delete
              </Button>
            )}
          </>
        }
      />

      {def.kind && (
        <div className="mb-4 inline-flex rounded-lg border bg-card p-1" role="tablist">
          {(["en", "ar"] as const).map((l) => (
            <button key={l} type="button" role="tab" aria-selected={tab === l} onClick={() => setTab(l)} className={cn("rounded-md px-4 py-1.5 text-sm font-medium", tab === l ? "bg-ink text-white" : "text-muted-foreground hover:text-foreground")}>
              {l === "en" ? "English" : "العربية Arabic"}
            </button>
          ))}
        </div>
      )}

      {tab === "en" ? (
        <div className="space-y-5">
          {sections.map((s, i) => (
            <section key={i} className="rounded-xl border bg-card p-4 shadow-sm sm:p-5">
              {s.title && <h2 className="mb-4 font-sans text-base font-semibold">{s.title}</h2>}
              <div className="grid gap-4 sm:grid-cols-2">{s.fields.map(renderField)}</div>
            </section>
          ))}
        </div>
      ) : (
        <section className="space-y-4 rounded-xl border bg-card p-4 shadow-sm sm:p-5">
          <p className="text-sm text-muted-foreground">Arabic visitors see these texts. Empty fields show the English text. Photos, prices and switches are shared with English.</p>
          <AutoTranslateButton
            jobs={() =>
              trFields
                .filter((f) => {
                  const en = values[f.name];
                  const cur = ar[f.name];
                  const hasEn = Array.isArray(en) ? en.length > 0 : !!String(en ?? "").trim();
                  const hasAr = Array.isArray(cur) ? cur.some((x) => String(x).trim()) : !!String(cur ?? "").replace(/<[^>]*>/g, "").trim();
                  return hasEn && !hasAr;
                })
                .map((f) => ({ key: f.name, type: translateType(f), en: values[f.name] }))
            }
            onResult={(out) => {
              setAr((prev) => ({ ...prev, ...out }));
              setDirty(true);
            }}
          />
          <div className="grid gap-4">
            {trFields.map((f) => {
              const fid = `ar-${f.name}`;
              const en = values[f.name];
              const v = ar[f.name];
              let control: React.ReactNode;
              if (f.type === "strings") control = <StringsField dir="rtl" value={(v as string[]) || []} onChange={(list) => setArField(f.name, list)} englishHints={(en as string[]) || []} />;
              else if (f.type === "richtext") control = <RTE id={fid} dir="rtl" value={String(v ?? "")} onChange={(html) => setArField(f.name, html)} />;
              else if (f.type === "textarea") control = <Textarea id={fid} dir="rtl" rows={4} value={String(v ?? "")} onChange={(e) => setArField(f.name, e.target.value)} placeholder={String(en ?? "")} />;
              else control = <Input id={fid} dir="rtl" value={String(v ?? "")} onChange={(e) => setArField(f.name, e.target.value)} placeholder={String(en ?? "")} />;
              return (
                <Field key={f.name} label={f.label} htmlFor={fid} hint={f.type === "strings" ? "One line per English line (shown greyed out)." : undefined}>
                  {control}
                </Field>
              );
            })}
          </div>
        </section>
      )}

      <div className="fixed inset-x-0 bottom-0 z-20 border-t bg-card/95 p-3 backdrop-blur lg:start-64">
        <div className="mx-auto flex max-w-6xl items-center justify-end gap-3 px-1 sm:px-3 lg:px-5">
          {dirty && <span className="text-xs text-amber-700">Unsaved changes</span>}
          <Button type="button" variant="ghost" onClick={() => router.push(`/admin/${def.key}`)}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving} className="min-w-28">
            {saving ? <Loader2 className="me-1.5 h-4 w-4 animate-spin" /> : <Save className="me-1.5 h-4 w-4" />}
            {isNew ? "Create" : "Save"}
          </Button>
        </div>
      </div>
    </form>
  );
}
