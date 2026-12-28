"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2, Plus, Save, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { ICON_NAMES, Icon } from "@/components/site/Icon";
import { useUploadsRunning } from "./uploads";

/* ------------------------------------------------------------------ API */

export class ApiError extends Error {
  status: number;
  /** Form field the message is about, when the server names one. */
  field?: string;
  /** Places that still use a file that was about to be deleted. */
  usedIn?: string[];
  constructor(message: string, status: number, extra: { field?: string; usedIn?: string[] } = {}) {
    super(message);
    this.status = status;
    this.field = extra.field;
    this.usedIn = extra.usedIn;
  }
}

/** JSON request to the admin API. The session cookie goes along automatically. */
export async function api<T = unknown>(url: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const method = init.method || (init.body ? "POST" : "GET");
  let res: Response;
  try {
    res = await fetch(url, {
      method,
      headers: init.body ? { "Content-Type": "application/json" } : undefined,
      body: init.body ? JSON.stringify(init.body) : undefined,
      cache: "no-store",
    });
  } catch {
    throw new ApiError(method === "GET" ? "No connection. Check your internet and try again." : "No connection, so nothing was saved. Check your internet and try again.", 0);
  }
  if (res.status === 401) {
    // While saving, stay on the page: leaving would throw away everything typed.
    if (method !== "GET") throw new ApiError("You were signed out. Sign in again in a new tab, then come back here and save again.", 401);
    window.location.href = `/admin/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`;
    throw new ApiError("Please sign in again.", 401);
  }
  const json = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(json?.error || `The server did not answer (${res.status}). Try again in a minute.`, res.status, { field: json?.field, usedIn: json?.usedIn });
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

export function Field({ label, hint, error, children, className, htmlFor, required, name }: { label: string; hint?: React.ReactNode; error?: string; children: React.ReactNode; className?: string; htmlFor?: string; required?: boolean; name?: string }) {
  return (
    <div data-field={name} className={cn("scroll-mt-24 space-y-1.5", error && "rounded-lg border border-red-300 bg-red-50/60 p-2.5", className)}>
      <label htmlFor={htmlFor} className="block text-sm font-medium">
        {label}
        {required && <span className="text-red-600"> *</span>}
      </label>
      {children}
      {error && (
        <p className="text-xs font-medium text-red-700" role="alert">
          {error}
        </p>
      )}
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
  "flex w-full rounded-md border border-input bg-background px-3 py-2 text-base md:text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1";

/** Which old line each new line came from; null for a line that was just added. */
export type LineMap = (number | null)[];

/** Moves Arabic lines along with their English lines after lines were added or removed. */
export function followLines(ar: unknown, map: LineMap): string[] {
  const old = Array.isArray(ar) ? (ar as unknown[]) : [];
  return map.map((i) => (i !== null && typeof old[i] === "string" ? (old[i] as string) : ""));
}

/** A list of short texts, one per row. Enter starts the next line; pasting several lines fills several rows. */
export function StringsField({ value, onChange, dir, placeholder, englishHints }: { value: string[]; onChange: (v: string[], map?: LineMap) => void; dir?: "rtl" | "ltr"; placeholder?: string; englishHints?: string[] }) {
  const rows = englishHints ? englishHints.map((_, i) => value[i] ?? "") : value;
  const box = useRef<HTMLDivElement>(null);
  const focusRow = useRef<number | null>(null);
  useEffect(() => {
    if (focusRow.current === null) return;
    box.current?.querySelectorAll<HTMLInputElement>("input")[focusRow.current]?.focus();
    focusRow.current = null;
  }, [rows.length]);
  const insert = (at: number, lines: string[]) => {
    focusRow.current = at + lines.length - 1;
    const old = rows.map((_, i) => i);
    onChange([...rows.slice(0, at), ...lines, ...rows.slice(at)], [...old.slice(0, at), ...lines.map(() => null), ...old.slice(at)]);
  };
  return (
    <div className="space-y-2" ref={box}>
      {rows.map((v, i) => (
        <div key={i} className="flex items-center gap-2">
          <Input
            dir={dir}
            value={v}
            aria-label={`Line ${i + 1}`}
            placeholder={englishHints?.[i] || placeholder}
            onChange={(e) => {
              const next = [...rows];
              next[i] = e.target.value;
              onChange(next);
            }}
            onKeyDown={(e) => {
              if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
              e.preventDefault();
              if (englishHints) box.current?.querySelectorAll<HTMLInputElement>("input")[i + 1]?.focus();
              else if (v.trim()) insert(i + 1, [""]);
            }}
            onPaste={(e) => {
              const lines = e.clipboardData
                .getData("text")
                .split(/\r?\n/)
                .map((x) => x.replace(/^\s*(?:[-*•✓✔]|\d+[.)])\s+/, "").trim())
                .filter(Boolean);
              if (lines.length < 2) return;
              e.preventDefault();
              if (englishHints) {
                const next = [...rows];
                lines.forEach((x, k) => i + k < next.length && (next[i + k] = x));
                onChange(next);
              } else if (v.trim()) insert(i + 1, lines);
              else {
                const old = rows.map((_, k) => k);
                focusRow.current = i + lines.length - 1;
                onChange([...rows.slice(0, i), ...lines, ...rows.slice(i + 1)], [...old.slice(0, i + 1), ...lines.slice(1).map(() => null), ...old.slice(i + 1)]);
              }
            }}
          />
          {!englishHints && (
            <Button
              type="button"
              size="icon"
              variant="ghost"
              className="shrink-0 text-red-600"
              onClick={() => {
                const keep = rows.map((_, j) => j).filter((j) => j !== i);
                onChange(
                  keep.map((j) => rows[j]),
                  keep,
                );
              }}
              aria-label={`Remove line ${i + 1}`}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          )}
        </div>
      ))}
      {!englishHints && (
        <Button type="button" size="sm" variant="outline" onClick={() => insert(rows.length, [""])}>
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

/** Enter in a one-line box must not save a half-filled form; the Save button (or Ctrl+S) does that. */
export function ignoreEnter(e: React.KeyboardEvent) {
  const t = e.target as HTMLElement;
  if (e.key === "Enter" && t instanceof HTMLInputElement && !["submit", "button", "checkbox", "radio", "file"].includes(t.type)) e.preventDefault();
}

/** Bar with the Save button at the bottom of every form. Waits for photos that are still uploading; Ctrl+S (Cmd+S) saves. */
export function SaveBar({ dirty, saving, label = "Save", onSave, children }: { dirty: boolean; saving: boolean; label?: string; onSave: () => void; children?: React.ReactNode }) {
  const uploading = useUploadsRunning();
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== "s") return;
      e.preventDefault();
      if (!document.querySelector("[role=dialog][aria-modal=true]")) button.current?.click();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  return (
    <div className="fixed inset-x-0 bottom-0 z-20 border-t bg-card/95 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur lg:start-64">
      <div className="mx-auto flex max-w-6xl items-center justify-end gap-3 px-1 sm:px-3 lg:px-5">
        <span className="min-w-0 truncate text-xs text-amber-700" role="status">
          {uploading > 0 ? `Uploading ${uploading} ${uploading === 1 ? "file" : "files"}, please wait…` : dirty ? "Unsaved changes" : ""}
        </span>
        {children}
        <Button ref={button} type="button" onClick={onSave} disabled={saving || uploading > 0} className="min-w-28 shrink-0">
          {saving || uploading > 0 ? <Loader2 className="me-1.5 h-4 w-4 animate-spin" /> : <Save className="me-1.5 h-4 w-4" />}
          {label}
        </Button>
      </div>
    </div>
  );
}
