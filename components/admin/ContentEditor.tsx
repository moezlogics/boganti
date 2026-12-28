"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, ChevronDown, ExternalLink, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { inferFields, type InferredField } from "@/lib/content/infer";
import { FIELD_LABELS } from "@/lib/content/pages";
import { AdminHeader, ErrorBox, Field, IconSelect, LoadingRows, SaveBar, StringsField, Toggle, api, errorMessage, followLines } from "./kit";
import { ImageField, ImagesField, VideoField } from "./media-fields";
import { useUploadsRunning } from "./uploads";
import { useUnsaved } from "./use-unsaved";
import { AutoTranslateButton, type TranslateJob } from "./AutoTranslate";
import { RELATED_ADMIN } from "@/lib/admin/related";

type Doc = Record<string, unknown>;
type Path = (string | number)[];
type Loaded = { key: string; label: string; path: string | null; en: Doc; ar: Doc; defaults: Doc; updatedAt: string | null };

function getAt(obj: unknown, path: Path): unknown {
  let cur: unknown = obj;
  for (const p of path) {
    if (cur === null || cur === undefined || typeof cur !== "object") return undefined;
    cur = (cur as Record<string | number, unknown>)[p];
  }
  return cur;
}

function setAt<T>(obj: T, path: Path, value: unknown): T {
  if (!path.length) return value as T;
  const [head, ...rest] = path;
  const base: Record<string | number, unknown> | unknown[] = Array.isArray(obj) ? [...obj] : { ...((obj as Record<string, unknown>) || {}) };
  if (Array.isArray(base) && typeof head === "number") {
    while (base.length < head) base.push(undefined);
  }
  (base as Record<string | number, unknown>)[head] = setAt((base as Record<string | number, unknown>)[head], rest, value);
  return base as T;
}

const isImageListField = (f: InferredField) => f.kind === "list" && f.item.length === 1 && f.item[0].key === "src" && f.item[0].kind === "image";

/** Collects empty Arabic text fields for machine translation. */
function collectJobs(fields: InferredField[], en: unknown, ar: unknown, path: Path, out: TranslateJob[]) {
  for (const f of fields) {
    const p = [...path, f.key];
    const enV = getAt(en, [f.key]);
    const arV = getAt(ar, [f.key]);
    if (f.kind === "text" && f.translatable) {
      if (typeof enV === "string" && enV.trim() && !(typeof arV === "string" && arV.trim())) out.push({ key: JSON.stringify(p), type: f.long ? "textarea" : "text", en: enV });
    } else if (f.kind === "strings" && f.translatable) {
      const list = Array.isArray(enV) ? (enV as string[]) : [];
      const cur = Array.isArray(arV) ? (arV as string[]) : [];
      list.forEach((s, i) => {
        if (s && !(cur[i] && String(cur[i]).trim())) out.push({ key: JSON.stringify([...p, i]), type: "text", en: s });
      });
    } else if (f.kind === "group") {
      collectJobs(f.fields, enV, arV, p, out);
    } else if (f.kind === "list" && !isImageListField(f)) {
      const list = Array.isArray(enV) ? enV : [];
      list.forEach((item, i) => collectJobs(f.item, item, Array.isArray(arV) ? arV[i] : undefined, [...p, i], out));
    }
  }
}

/** Leaves out empty lines of text lists, together with the Arabic line next to each. */
function withoutEmptyLines(fields: InferredField[], en: unknown, ar: unknown): [unknown, unknown] {
  if (!en || typeof en !== "object") return [en, ar];
  const outEn = { ...(en as Doc) };
  const outAr = ar && typeof ar === "object" ? { ...(ar as Doc) } : ar;
  const put = (key: string, a: unknown, b: unknown) => {
    outEn[key] = a;
    if (outAr && typeof outAr === "object" && b !== undefined) (outAr as Doc)[key] = b;
  };
  for (const f of fields) {
    const a = outEn[f.key];
    const b = getAt(ar, [f.key]);
    if (f.kind === "strings" && Array.isArray(a)) {
      const keep = a.map((_, i) => i).filter((i) => String(a[i] ?? "").trim());
      if (keep.length < a.length) put(f.key, keep.map((i) => a[i]), Array.isArray(b) ? followLines(b, keep) : b);
    } else if (f.kind === "group") put(f.key, ...withoutEmptyLines(f.fields, a, b));
    else if (f.kind === "list" && !isImageListField(f) && Array.isArray(a)) {
      const pairs = a.map((item, i) => withoutEmptyLines(f.item, item, Array.isArray(b) ? b[i] : undefined));
      put(f.key, pairs.map((x) => x[0]), Array.isArray(b) ? pairs.map((x) => x[1] ?? null) : b);
    }
  }
  return [outEn, outAr];
}

function hasArabicText(fields: InferredField[]): boolean {
  return fields.some((f) => (f.kind === "text" && f.translatable) || (f.kind === "strings" && f.translatable) || (f.kind === "group" && hasArabicText(f.fields)) || (f.kind === "list" && !isImageListField(f) && hasArabicText(f.item)));
}

export function ContentEditor({ pageKey }: { pageKey: string }) {
  const [doc, setDoc] = useState<Loaded | null>(null);
  const [en, setEn] = useState<Doc>({});
  const [ar, setAr] = useState<Doc>({});
  const [lang, setLang] = useState<"en" | "ar">("en");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    api<Loaded>(`/api/admin/content/${pageKey}`)
      .then((d) => {
        setDoc(d);
        setEn(d.en);
        setAr(d.ar || {});
      })
      .catch((e) => setError(errorMessage(e)));
  }, [pageKey]);

  const edits = useRef(0);
  const uploading = useUploadsRunning() > 0;
  useUnsaved(dirty || uploading);

  const fields = useMemo(() => (doc ? inferFields(doc.defaults, FIELD_LABELS) : []), [doc]);

  async function save() {
    if (saving) return;
    setSaving(true);
    const at = edits.current;
    try {
      const [cleanEn, cleanAr] = withoutEmptyLines(fields, en, ar) as [Doc, Doc];
      await api(`/api/admin/content/${pageKey}`, { method: "PUT", body: { en: cleanEn, ar: cleanAr } });
      // Something typed while saving stays, and still counts as unsaved.
      if (edits.current === at) {
        setEn(cleanEn);
        setAr(cleanAr);
        setDirty(false);
      }
      toast.success("Saved. The website shows the change now.");
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  if (error) return <ErrorBox message={error} onRetry={() => window.location.reload()} />;
  if (!doc) return <LoadingRows rows={8} />;

  const touch = () => {
    edits.current++;
    setDirty(true);
  };
  // A function gets the value as it is at that moment, e.g. for photos that finish uploading later.
  const resolve = (d: Doc, p: Path, v: unknown) => setAt(d, p, typeof v === "function" ? v(getAt(d, p)) : v);
  const setEnAt = (p: Path, v: unknown) => {
    setEn((d) => resolve(d, p, v));
    touch();
  };
  const setArAt = (p: Path, v: unknown) => {
    setAr((d) => resolve(d, p, v));
    touch();
  };

  return (
    <div className="pb-24">
      <Link href="/admin/content" className="mb-3 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> Page texts & photos
      </Link>
      <AdminHeader
        title={doc.label}
        description={
          <>
            Edit the texts, photos and buttons of this page. Put a word between stars to show it in gold, e.g. <code className="rounded bg-muted px-1">Our *Fleet*</code>.
          </>
        }
        actions={
          doc.path && (
            <Button asChild variant="outline" size="sm">
              <a href={doc.path} target="_blank" rel="noopener">
                <ExternalLink className="me-1.5 h-4 w-4" /> View page
              </a>
            </Button>
          )
        }
      />
      {RELATED_ADMIN[doc.key]?.length ? (
        <div className="mb-5 rounded-xl border border-dashed bg-card/60 p-3 text-sm">
          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">Cards, prices and lists on this page are edited in</p>
          <div className="flex flex-wrap gap-1.5">
            {RELATED_ADMIN[doc.key].map((r) => (
              <Link key={r.href} href={r.href} title={r.hint} className="inline-flex items-center gap-1.5 rounded-full border bg-background px-3 py-1 hover:border-ink hover:bg-accent">
                {r.label} <ArrowRight className="h-3.5 w-3.5" aria-hidden />
              </Link>
            ))}
          </div>
        </div>
      ) : null}
      <div className="mb-4 inline-flex rounded-lg border bg-card p-1" role="tablist">
        {(["en", "ar"] as const).map((l) => (
          <button key={l} type="button" role="tab" aria-selected={lang === l} onClick={() => setLang(l)} className={cn("rounded-md px-4 py-1.5 text-sm font-medium", lang === l ? "bg-ink text-white" : "text-muted-foreground hover:text-foreground")}>
            {l === "en" ? "English" : "العربية Arabic"}
          </button>
        ))}
      </div>

      {lang === "ar" && (
        <div className="mb-4 space-y-3 rounded-xl border bg-card p-4 shadow-sm">
          <p className="text-sm text-muted-foreground">Only texts are translated. Photos, prices, icons and switches come from the English version. Empty Arabic fields show the English text.</p>
          <AutoTranslateButton
            jobs={() => {
              const out: TranslateJob[] = [];
              collectJobs(fields, en, ar, [], out);
              return out;
            }}
            onResult={(values) => {
              setAr((d) => {
                let next = d;
                for (const [k, v] of Object.entries(values)) next = setAt(next, JSON.parse(k) as Path, v);
                return next;
              });
              touch();
            }}
          />
        </div>
      )}

      <div className="space-y-4">
        {fields.map((f) => (lang === "ar" && !hasArabicText([f]) ? null : <Section key={f.key} field={f} lang={lang} en={en} ar={ar} path={[f.key]} setEn={setEnAt} setAr={setArAt} />))}
      </div>

      <SaveBar dirty={dirty} saving={saving} onSave={save} />
    </div>
  );
}

type Ctx = { lang: "en" | "ar"; en: Doc; ar: Doc; setEn: (p: Path, v: unknown) => void; setAr: (p: Path, v: unknown) => void };

/** A top-level block of the page (Hero, Why choose us…), collapsible. */
function Section({ field, path, ...ctx }: { field: InferredField; path: Path } & Ctx) {
  const [open, setOpen] = useState(true);
  if (field.kind !== "group") {
    return (
      <div className="rounded-xl border bg-card p-4 shadow-sm sm:p-5">
        <FieldEditor field={field} path={path} {...ctx} />
      </div>
    );
  }
  return (
    <section className="rounded-xl border bg-card shadow-sm">
      <button type="button" onClick={() => setOpen((o) => !o)} className="flex w-full items-center justify-between p-4 text-start sm:px-5" aria-expanded={open}>
        <span className="font-sans text-base font-semibold">{field.label}</span>
        <ChevronDown className={cn("h-4 w-4 transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div className="grid gap-4 border-t p-4 sm:grid-cols-2 sm:p-5">
          {field.fields.map((f) => (ctx.lang === "ar" && !hasArabicText([f]) ? null : <FieldEditor key={f.key} field={f} path={[...path, f.key]} {...ctx} />))}
        </div>
      )}
    </section>
  );
}

function FieldEditor({ field: f, path, lang, en, ar, setEn, setAr }: { field: InferredField; path: Path } & Ctx) {
  const id = `c-${path.join("-")}`;
  const enV = getAt(en, path);
  const arV = getAt(ar, path);
  const wide = f.kind === "list" || f.kind === "strings" || f.kind === "group" || (f.kind === "text" && f.long) || f.kind === "image" || f.kind === "video";
  const span = wide ? "sm:col-span-2" : undefined;
  const ctx = { lang, en, ar, setEn, setAr };

  if (lang === "ar") {
    if (f.kind === "text") {
      if (!f.translatable) return null;
      const props = { id, dir: "rtl" as const, value: String(arV ?? ""), placeholder: String(enV ?? ""), onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setAr(path, e.target.value) };
      return (
        <Field label={f.label} htmlFor={id} className={span} hint={enV ? <span dir="ltr">EN: {String(enV)}</span> : undefined}>
          {f.long ? <Textarea rows={3} {...props} /> : <Input {...props} />}
        </Field>
      );
    }
    if (f.kind === "strings") {
      return (
        <Field label={f.label} className={span}>
          <StringsField dir="rtl" value={(arV as string[]) || []} englishHints={(enV as string[]) || []} onChange={(v) => setAr(path, v)} />
        </Field>
      );
    }
    if (f.kind === "group") {
      return (
        <fieldset className="space-y-3 rounded-lg border p-3 sm:col-span-2">
          <legend className="px-1 text-sm font-semibold">{f.label}</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {f.fields.map((sub) => (hasArabicText([sub]) ? <FieldEditor key={sub.key} field={sub} path={[...path, sub.key]} {...ctx} /> : null))}
          </div>
        </fieldset>
      );
    }
    if (f.kind === "list" && !isImageListField(f)) {
      const list = Array.isArray(enV) ? enV : [];
      return (
        <div className="space-y-3 sm:col-span-2">
          <p className="text-sm font-semibold">{f.label}</p>
          {list.map((_, i) => (
            <div key={i} className="grid gap-3 rounded-lg border bg-muted/30 p-3 sm:grid-cols-2">
              <p className="text-xs font-medium text-muted-foreground sm:col-span-2">#{i + 1}</p>
              {f.item.map((sub) => (hasArabicText([sub]) ? <FieldEditor key={sub.key} field={sub} path={[...path, i, sub.key]} {...ctx} /> : null))}
            </div>
          ))}
        </div>
      );
    }
    return null;
  }

  switch (f.kind) {
    case "text": {
      const props = { id, value: String(enV ?? ""), onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setEn(path, e.target.value) };
      return (
        <Field label={f.label} htmlFor={id} className={span}>
          {f.long ? <Textarea rows={3} {...props} /> : <Input {...props} />}
        </Field>
      );
    }
    case "number":
      return (
        <Field label={f.label} htmlFor={id}>
          <Input id={id} type="number" value={enV === undefined || enV === null ? "" : String(enV)} onChange={(e) => setEn(path, e.target.value === "" ? 0 : Number(e.target.value))} />
        </Field>
      );
    case "boolean":
      return (
        <div className={span}>
          <Toggle id={id} checked={!!enV} onChange={(v) => setEn(path, v)} label={f.label} />
        </div>
      );
    case "image":
      return (
        <Field label={f.label} htmlFor={id} className={span}>
          <ImageField id={id} value={String(enV ?? "")} onChange={(v) => setEn(path, v)} />
        </Field>
      );
    case "video":
      return (
        <Field label={f.label} htmlFor={id} className={span}>
          <VideoField id={id} value={String(enV ?? "")} onChange={(v) => setEn(path, v)} />
        </Field>
      );
    case "icon":
      return (
        <Field label={f.label} htmlFor={id}>
          <IconSelect id={id} value={String(enV ?? "")} onChange={(v) => setEn(path, v)} />
        </Field>
      );
    case "strings":
      return (
        <Field label={f.label} className={span}>
          <StringsField
            value={(enV as string[]) || []}
            onChange={(v, map) => {
              setEn(path, v);
              // Arabic lines move along with their English lines.
              if (map && Array.isArray(arV)) setAr(path, followLines(arV, map));
            }}
          />
        </Field>
      );
    case "group":
      return (
        <fieldset className="space-y-3 rounded-lg border p-3 sm:col-span-2">
          <legend className="px-1 text-sm font-semibold">{f.label}</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {f.fields.map((sub) => (
              <FieldEditor key={sub.key} field={sub} path={[...path, sub.key]} {...ctx} />
            ))}
          </div>
        </fieldset>
      );
    case "list": {
      if (isImageListField(f)) {
        return (
          <Field label={f.label} className="sm:col-span-2">
            <ImagesField value={(enV as string[]) || []} onChange={(v) => setEn(path, typeof v === "function" ? (prev: unknown) => v((prev as string[]) || []) : v)} />
          </Field>
        );
      }
      return <ListEditor field={f} path={path} {...ctx} />;
    }
  }
}

function ListEditor({ field: f, path, ...ctx }: { field: Extract<InferredField, { kind: "list" }>; path: Path } & Ctx) {
  const list = (Array.isArray(getAt(ctx.en, path)) ? getAt(ctx.en, path) : []) as unknown[];
  const arList = (Array.isArray(getAt(ctx.ar, path)) ? getAt(ctx.ar, path) : []) as unknown[];
  // Arabic follows English item by item, so it moves along with every change.
  const change = (next: unknown[], nextAr: unknown[]) => {
    ctx.setEn(path, next);
    if (arList.length) ctx.setAr(path, nextAr);
  };
  const move = (i: number, d: number) => {
    const a = [...list];
    // Same length as the English list, so every Arabic item keeps its place.
    const b = list.map((_, k) => arList[k] ?? null);
    const [x] = a.splice(i, 1);
    a.splice(i + d, 0, x);
    const [y] = b.splice(i, 1);
    b.splice(i + d, 0, y);
    change(a, b);
  };
  return (
    <div className="space-y-3 sm:col-span-2">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold">
          {f.label} <span className="font-normal text-muted-foreground">({list.length})</span>
        </p>
      </div>
      {list.map((_, i) => (
        <div key={i} className="rounded-lg border bg-muted/30 p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">#{i + 1}</span>
            <div className="flex">
              <Button type="button" size="icon" variant="ghost" className="h-8 w-8" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Move up">
                <ArrowUp className="h-4 w-4" />
              </Button>
              <Button type="button" size="icon" variant="ghost" className="h-8 w-8" disabled={i === list.length - 1} onClick={() => move(i, 1)} aria-label="Move down">
                <ArrowDown className="h-4 w-4" />
              </Button>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="h-8 w-8 text-red-600"
                onClick={() => {
                  if (!window.confirm("Remove this item?")) return;
                  change(
                    list.filter((__, j) => j !== i),
                    arList.filter((__, j) => j !== i),
                  );
                }}
                aria-label="Remove item"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {f.item.map((sub) => (
              <FieldEditor key={sub.key} field={sub} path={[...path, i, sub.key]} {...ctx} />
            ))}
          </div>
        </div>
      ))}
      <div className="flex gap-2">
        <Button type="button" size="sm" variant="outline" onClick={() => ctx.setEn(path, [...list, JSON.parse(JSON.stringify(f.template))])}>
          <Plus className="me-1.5 h-4 w-4" /> Add item
        </Button>
      </div>
    </div>
  );
}
