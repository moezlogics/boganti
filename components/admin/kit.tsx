"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Film, ImagePlus, Library, Loader2, Plus, Trash2, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { ICON_NAMES, Icon } from "@/components/site/Icon";

/* ------------------------------------------------------------------ API */

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

/** JSON request to the admin API. The session cookie goes along automatically. */
export async function api<T = unknown>(url: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const isForm = typeof FormData !== "undefined" && init.body instanceof FormData;
  const res = await fetch(url, {
    method: init.method || (init.body ? "POST" : "GET"),
    headers: init.body && !isForm ? { "Content-Type": "application/json" } : undefined,
    body: init.body ? (isForm ? (init.body as FormData) : JSON.stringify(init.body)) : undefined,
    cache: "no-store",
  });
  if (res.status === 401) {
    window.location.href = `/admin/login?next=${encodeURIComponent(window.location.pathname)}`;
    throw new ApiError("Please sign in again.", 401);
  }
  const json = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(json?.error || `Request failed (${res.status})`, res.status);
  return json?.data as T;
}

export function errorMessage(e: unknown, fallback = "Something went wrong") {
  return e instanceof Error && e.message ? e.message : fallback;
}

/** Loads a URL once and gives a reload function. */
export function useApi<T>(url: string | null) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(!!url);
  const reload = useCallback(async () => {
    if (!url) return;
    setLoading(true);
    try {
      setData(await api<T>(url));
      setError(null);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [url]);
  useEffect(() => {
    reload();
  }, [reload]);
  return { data, setData, error, loading, reload };
}

export async function uploadFile(file: File): Promise<{ url: string }> {
  const form = new FormData();
  form.append("file", file);
  return api<{ url: string }>("/api/admin/media", { method: "POST", body: form });
}

/* ------------------------------------------------------------------ Layout bits */

export function AdminHeader({ title, description, actions }: { title: string; description?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="font-sans text-2xl font-semibold tracking-tight">{title}</h1>
        {description && <p className="mt-1 max-w-3xl text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({ title, description, children, className, actions }: { title?: string; description?: string; children: React.ReactNode; className?: string; actions?: React.ReactNode }) {
  return (
    <section className={cn("rounded-xl border bg-card p-4 shadow-sm sm:p-5", className)}>
      {(title || actions) && (
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            {title && <h2 className="font-sans text-base font-semibold">{title}</h2>}
            {description && <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>}
          </div>
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

export function EmptyState({ title, text, action }: { title: string; text?: string; action?: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed p-10 text-center">
      <p className="font-medium">{title}</p>
      {text && <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function LoadingRows({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-2" aria-busy>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="h-16 animate-pulse rounded-lg bg-muted" />
      ))}
    </div>
  );
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800" role="alert">
      {message}
      {onRetry && (
        <button type="button" onClick={onRetry} className="ms-3 font-medium underline">
          Try again
        </button>
      )}
    </div>
  );
}

export function Field({ label, hint, children, className, htmlFor, required }: { label: string; hint?: React.ReactNode; children: React.ReactNode; className?: string; htmlFor?: string; required?: boolean }) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <label htmlFor={htmlFor} className="block text-sm font-medium">
        {label}
        {required && <span className="text-red-600"> *</span>}
      </label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function Toggle({ checked, onChange, label, hint, id }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string; id?: string }) {
  return (
    <label htmlFor={id} className="flex cursor-pointer items-start gap-3 rounded-lg border bg-background p-3 hover:bg-accent/40">
      <input id={id} type="checkbox" className="mt-0.5 h-4 w-4 accent-[hsl(var(--gold))]" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>
        <span className="block text-sm font-medium">{label}</span>
        {hint && <span className="block text-xs text-muted-foreground">{hint}</span>}
      </span>
    </label>
  );
}

export const inputClass =
  "flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1";

/* ------------------------------------------------------------------ Media */

type MediaRow = { id: string; url: string; name: string; mime: string };

/** Modal that lists the media library and returns the picked URL. */
export function MediaPicker({ open, onClose, onPick, kind = "image" }: { open: boolean; onClose: () => void; onPick: (url: string) => void; kind?: "image" | "video" }) {
  const { data, loading } = useApi<MediaRow[]>(open ? "/api/admin/media" : null);
  const [q, setQ] = useState("");
  const up = useUpload((url) => {
    onPick(url);
    onClose();
  });
  if (!open) return null;
  const term = q.trim().toLowerCase();
  const rows = (data || []).filter((m) => (kind === "video" ? m.mime.startsWith("video/") : m.mime.startsWith("image/")) && (!term || m.name.toLowerCase().includes(term)));
  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-label="Media library" onClick={onClose}>
      <div className="max-h-[85vh] w-full max-w-3xl overflow-hidden rounded-xl bg-card shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex flex-wrap items-center gap-2 border-b p-4">
          <p className="me-auto font-semibold">Media library</p>
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search…" aria-label="Search media" className="h-9 w-40" />
          <input ref={up.input} type="file" accept={kind === "video" ? "video/mp4,video/webm" : "image/*"} className="hidden" onChange={(e) => up.onFile(e.target.files?.[0])} />
          <Button type="button" size="sm" disabled={up.busy} onClick={() => up.input.current?.click()}>
            {up.busy ? <Loader2 className="me-1.5 h-4 w-4 animate-spin" /> : <Upload className="me-1.5 h-4 w-4" />} Upload new
          </Button>
          <button type="button" onClick={onClose} className="rounded-md p-1.5 hover:bg-accent" aria-label="Close">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="max-h-[70vh] overflow-y-auto p-4">
          {loading ? (
            <LoadingRows rows={3} />
          ) : rows.length === 0 ? (
            <EmptyState title={term ? "No matches" : "Nothing uploaded yet"} text={term ? "Try another name." : "Use “Upload new” above to add a file."} />
          ) : (
            <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4">
              {rows.map((m) => (
                <li key={m.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onPick(m.url);
                      onClose();
                    }}
                    className="group block w-full overflow-hidden rounded-lg border text-start hover:ring-2 hover:ring-gold"
                  >
                    {m.mime.startsWith("video/") ? (
                      <span className="flex aspect-square items-center justify-center bg-muted">
                        <Film className="h-8 w-8 text-muted-foreground" />
                      </span>
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={m.url} alt="" className="aspect-square w-full object-cover" loading="lazy" />
                    )}
                    <span className="block truncate px-2 py-1 text-xs">{m.name}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

function useUpload(onDone: (url: string) => void) {
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  async function onFile(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    try {
      const row = await uploadFile(file);
      onDone(row.url);
      toast.success("Uploaded");
    } catch (e) {
      toast.error(errorMessage(e, "Upload failed"));
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }
  return { busy, input, onFile };
}

/** One image: preview, path box, upload and library buttons. */
export function ImageField({ value, onChange, id }: { value: string; onChange: (url: string) => void; id?: string }) {
  const { busy, input, onFile } = useUpload(onChange);
  const [lib, setLib] = useState(false);
  return (
    <div className="flex items-start gap-3">
      <div className="flex h-20 w-28 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-muted">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {value ? <img src={value} alt="" className="h-full w-full object-contain" /> : <ImagePlus className="h-6 w-6 text-muted-foreground" aria-hidden />}
      </div>
      <div className="min-w-0 flex-1 space-y-2">
        <Input id={id} value={value} onChange={(e) => onChange(e.target.value)} placeholder="/uploads/… or /media/…" />
        <div className="flex flex-wrap gap-2">
          <Button type="button" size="sm" variant="outline" onClick={() => input.current?.click()} disabled={busy}>
            {busy ? <Loader2 className="me-1.5 h-4 w-4 animate-spin" /> : <ImagePlus className="me-1.5 h-4 w-4" />}
            Upload
          </Button>
          <Button type="button" size="sm" variant="outline" onClick={() => setLib(true)}>
            <Library className="me-1.5 h-4 w-4" /> Library
          </Button>
          {value && (
            <Button type="button" size="sm" variant="ghost" onClick={() => onChange("")}>
              <X className="me-1 h-4 w-4" /> Remove
            </Button>
          )}
        </div>
        <input ref={input} type="file" accept="image/*" hidden onChange={(e) => onFile(e.target.files?.[0])} />
      </div>
      <MediaPicker open={lib} onClose={() => setLib(false)} onPick={onChange} />
    </div>
  );
}

export function VideoField({ value, onChange, id }: { value: string; onChange: (url: string) => void; id?: string }) {
  const { busy, input, onFile } = useUpload(onChange);
  const [lib, setLib] = useState(false);
  return (
    <div className="space-y-2">
      <Input id={id} value={value} onChange={(e) => onChange(e.target.value)} placeholder="/videos/… or /uploads/…mp4" />
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" variant="outline" onClick={() => input.current?.click()} disabled={busy}>
          {busy ? <Loader2 className="me-1.5 h-4 w-4 animate-spin" /> : <Film className="me-1.5 h-4 w-4" />}
          Upload MP4
        </Button>
        <Button type="button" size="sm" variant="outline" onClick={() => setLib(true)}>
          <Library className="me-1.5 h-4 w-4" /> Library
        </Button>
        {value && (
          <Button type="button" size="sm" variant="ghost" onClick={() => onChange("")}>
            <X className="me-1 h-4 w-4" /> Remove
          </Button>
        )}
      </div>
      {value && <video src={value} className="max-h-40 rounded-lg border" muted controls preload="metadata" />}
      <p className="text-xs text-muted-foreground">Keep videos short and under 10 MB (MP4, H.264) so pages stay fast.</p>
      <input ref={input} type="file" accept="video/mp4,video/webm" hidden onChange={(e) => onFile(e.target.files?.[0])} />
      <MediaPicker open={lib} onClose={() => setLib(false)} onPick={onChange} kind="video" />
    </div>
  );
}

/** Several images with order arrows. */
export function ImagesField({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const { busy, input, onFile } = useUpload((url) => onChange([...value, url]));
  const [lib, setLib] = useState(false);
  const move = (i: number, d: number) => {
    const next = [...value];
    const [x] = next.splice(i, 1);
    next.splice(i + d, 0, x);
    onChange(next);
  };
  return (
    <div className="space-y-3">
      {value.length > 0 && (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {value.map((src, i) => (
            <li key={src + i} className="overflow-hidden rounded-lg border bg-card">
              <div className="relative aspect-[4/3] bg-muted">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt="" className="h-full w-full object-cover" />
                {i === 0 && <span className="absolute start-1.5 top-1.5 rounded bg-black/70 px-1.5 py-0.5 text-[10px] font-semibold text-white">Main</span>}
              </div>
              <div className="flex items-center justify-between p-1">
                <div className="flex">
                  <Button type="button" size="icon" variant="ghost" className="h-8 w-8" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Move earlier">
                    <ArrowUp className="h-4 w-4 -rotate-90 rtl:rotate-90" />
                  </Button>
                  <Button type="button" size="icon" variant="ghost" className="h-8 w-8" disabled={i === value.length - 1} onClick={() => move(i, 1)} aria-label="Move later">
                    <ArrowDown className="h-4 w-4 -rotate-90 rtl:rotate-90" />
                  </Button>
                </div>
                <Button type="button" size="icon" variant="ghost" className="h-8 w-8 text-red-600" onClick={() => onChange(value.filter((_, j) => j !== i))} aria-label="Remove photo">
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" variant="outline" onClick={() => input.current?.click()} disabled={busy}>
          {busy ? <Loader2 className="me-1.5 h-4 w-4 animate-spin" /> : <ImagePlus className="me-1.5 h-4 w-4" />}
          Upload photo
        </Button>
        <Button type="button" size="sm" variant="outline" onClick={() => setLib(true)}>
          <Library className="me-1.5 h-4 w-4" /> From library
        </Button>
      </div>
      <input ref={input} type="file" accept="image/*" hidden onChange={(e) => onFile(e.target.files?.[0])} />
      <MediaPicker open={lib} onClose={() => setLib(false)} onPick={(url) => onChange([...value, url])} />
    </div>
  );
}

/** A list of short texts, one per row. */
export function StringsField({ value, onChange, dir, placeholder, englishHints }: { value: string[]; onChange: (v: string[]) => void; dir?: "rtl" | "ltr"; placeholder?: string; englishHints?: string[] }) {
  const rows = englishHints ? englishHints.map((_, i) => value[i] ?? "") : value;
  return (
    <div className="space-y-2">
      {rows.map((v, i) => (
        <div key={i} className="flex items-center gap-2">
          <Input
            dir={dir}
            value={v}
            placeholder={englishHints?.[i] || placeholder}
            onChange={(e) => {
              const next = [...rows];
              next[i] = e.target.value;
              onChange(next);
            }}
          />
          {!englishHints && (
            <Button type="button" size="icon" variant="ghost" className="shrink-0 text-red-600" onClick={() => onChange(rows.filter((_, j) => j !== i))} aria-label="Remove line">
              <Trash2 className="h-4 w-4" />
            </Button>
          )}
        </div>
      ))}
      {!englishHints && (
        <Button type="button" size="sm" variant="outline" onClick={() => onChange([...rows, ""])}>
          <Plus className="me-1.5 h-4 w-4" /> Add line
        </Button>
      )}
    </div>
  );
}

export function IconSelect({ value, onChange, id }: { value: string; onChange: (v: string) => void; id?: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border bg-muted">
        <Icon name={value} className="h-5 w-5" />
      </span>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className={cn(inputClass, "h-10")}>
        {!ICON_NAMES.includes(value) && <option value={value}>{value || "—"}</option>}
        {ICON_NAMES.map((n) => (
          <option key={n} value={n}>
            {n}
          </option>
        ))}
      </select>
    </div>
  );
}

/** Asks before running a destructive action. */
export function useConfirm() {
  return (message: string) => window.confirm(message);
}
