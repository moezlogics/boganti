"use client";

import { useMemo, useRef, useState } from "react";
import { Check, Copy, Film, Loader2, Search, Trash2, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { IMAGE_ACCEPT, VIDEO_ACCEPT } from "@/lib/media-path";
import { AdminHeader, ApiError, EmptyState, ErrorBox, LoadingRows, api, errorMessage, useApi } from "@/components/admin/kit";
import { Thumb, UploadList, useFileDrop } from "@/components/admin/media-fields";
import { useUploads } from "@/components/admin/uploads";
import { useUnsaved } from "@/components/admin/use-unsaved";

type Media = { id: string; url: string; name: string; mime: string; size: number; createdAt: string; usedIn: string[] };
const FILTERS = [
  ["", "All"],
  ["used", "In use"],
  ["unused", "Not used"],
  ["video", "Videos"],
] as const;
const STEP = 60;
const fileSize = (n: number) => (n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

export default function MediaPage() {
  const { data, setData, loading, error, reload } = useApi<Media[]>("/api/admin/media?usage=1");
  const input = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<string>("");
  const [shown, setShown] = useState(STEP);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [deleting, setDeleting] = useState(0);
  const [copied, setCopied] = useState<string | null>(null);
  const up = useUploads(() => reload(), "any");
  const drop = useFileDrop(up.add);
  useUnsaved(up.busy);

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    return (data || []).filter(
      (m) => (!term || m.name.toLowerCase().includes(term) || m.usedIn.some((u) => u.toLowerCase().includes(term))) && (!filter || (filter === "video" ? m.mime.startsWith("video/") : filter === "used" ? m.usedIn.length > 0 : m.usedIn.length === 0)),
    );
  }, [data, q, filter]);

  const toggle = (id: string) =>
    setPicked((p) => {
      const next = new Set(p);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  async function remove(list: Media[]) {
    const used = list.filter((m) => m.usedIn.length);
    const one = list.length === 1;
    const question = used.length
      ? `${one ? "This file is" : `${used.length} of these ${list.length} files are`} still used in: ${[...new Set(used.flatMap((m) => m.usedIn))].slice(0, 6).join(", ")}. Those places will show an empty photo.\n\nDelete ${one ? "it" : "all"} anyway? This cannot be undone.`
      : `Delete ${one ? `"${list[0].name}"` : `these ${list.length} files`}? This cannot be undone.`;
    if (!window.confirm(question)) return;
    let failed = "";
    let inUse = 0;
    const gone = new Set<string>();
    setDeleting(list.length);
    for (const m of list) {
      try {
        // Only what the question named as used is deleted by force; a file put to use meanwhile is kept.
        await api(`/api/admin/media/${m.id}${m.usedIn.length ? "?force=1" : ""}`, { method: "DELETE" });
        gone.add(m.id);
      } catch (e) {
        if (e instanceof ApiError && e.status === 404) gone.add(m.id);
        else if (e instanceof ApiError && e.usedIn) inUse++;
        else failed = errorMessage(e);
      }
      setDeleting((n) => n - 1);
    }
    setDeleting(0);
    setData((d) => d?.filter((m) => !gone.has(m.id)) ?? d);
    setPicked((p) => new Set([...p].filter((id) => !gone.has(id))));
    if (gone.size) toast.success(gone.size === 1 ? "Deleted" : `${gone.size} files deleted`);
    if (inUse) toast.warning(`${inUse} kept, because they were put to use meanwhile.`);
    if (failed) toast.error(failed);
    if (inUse) reload();
  }

  const chosen = (data || []).filter((m) => picked.has(m.id));

  return (
    <div {...drop.props} className={cn("rounded-xl", drop.over && "ring-4 ring-gold ring-offset-8")}>
      <AdminHeader
        title="Media library"
        description="Photos and videos you uploaded. Photos are resized and converted by themselves so pages load fast. The original website photos live in /media and are not listed here."
        actions={
          <Button onClick={() => input.current?.click()}>
            <Upload className="me-1.5 h-4 w-4" /> Upload files
          </Button>
        }
      />
      <input
        ref={input}
        type="file"
        accept={`${IMAGE_ACCEPT},${VIDEO_ACCEPT}`}
        multiple
        hidden
        onChange={(e) => {
          up.add(e.target.files);
          e.target.value = "";
        }}
      />
      <div className="mb-4 space-y-3">
        <UploadList items={up.items} onRetry={up.retry} onDismiss={up.dismiss} />
        {!!data?.length && (
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setShown(STEP);
                }}
                placeholder="Search a file name, or the car that uses it…"
                className="ps-9"
                aria-label="Search files"
              />
            </div>
            <div className="no-scrollbar flex gap-1.5 overflow-x-auto" role="group" aria-label="Show">
              {FILTERS.map(([v, label]) => (
                <button key={v} type="button" aria-pressed={filter === v} onClick={() => setFilter(v)} className={cn("shrink-0 rounded-full border px-3 py-1.5 text-sm", filter === v ? "border-ink bg-ink text-white" : "bg-card hover:bg-accent")}>
                  {label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {error ? (
        <ErrorBox message={error} onRetry={reload} />
      ) : loading && !data ? (
        <LoadingRows rows={4} />
      ) : !data?.length ? (
        <EmptyState title="No uploads yet" text="Upload many photos at once here, or straight from any photo field." />
      ) : !rows.length ? (
        <EmptyState title="No matches" text="Try another name or filter." />
      ) : (
        <>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {rows.slice(0, shown).map((m) => {
              const on = picked.has(m.id);
              return (
                <li key={m.id} className={cn("overflow-hidden rounded-xl border bg-card shadow-sm", on && "ring-2 ring-gold")}>
                  <button type="button" onClick={() => toggle(m.id)} aria-pressed={on} aria-label={`Choose ${m.name}`} className="relative block aspect-square w-full bg-muted">
                    {m.mime.startsWith("video/") ? (
                      <span className="flex h-full items-center justify-center">
                        <Film className="h-10 w-10 text-muted-foreground" />
                      </span>
                    ) : (
                      <Thumb src={m.url} />
                    )}
                    <span className={cn("absolute end-2 top-2 flex h-6 w-6 items-center justify-center rounded-full border", on ? "border-gold bg-gold text-ink" : "border-white bg-black/30")}>{on && <Check className="h-4 w-4" />}</span>
                  </button>
                  <div className="p-2">
                    <p className="truncate text-xs font-medium" title={m.name}>
                      {m.name}
                    </p>
                    <p className={cn("truncate text-[11px]", m.usedIn.length ? "text-muted-foreground" : "text-amber-700")} title={m.usedIn.join(", ")}>
                      {fileSize(m.size)} · {m.usedIn.length ? m.usedIn[0] + (m.usedIn.length > 1 ? ` +${m.usedIn.length - 1}` : "") : "not used"}
                    </p>
                    <div className="mt-1 flex justify-between">
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        className="h-9 px-2"
                        onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(m.url);
                            setCopied(m.id);
                            setTimeout(() => setCopied(null), 1500);
                          } catch {
                            window.prompt("Copy this path:", m.url);
                          }
                        }}
                      >
                        {copied === m.id ? <Check className="me-1 h-3.5 w-3.5" /> : <Copy className="me-1 h-3.5 w-3.5" />} {copied === m.id ? "Copied" : "Path"}
                      </Button>
                      <Button type="button" size="icon" variant="ghost" className="h-9 w-9 text-red-600" disabled={deleting > 0} aria-label={`Delete ${m.name}`} onClick={() => remove([m])}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
          <div className="mt-4 flex flex-col items-center gap-3">
            {rows.length > shown && (
              <Button type="button" variant="outline" onClick={() => setShown((s) => s + STEP)}>
                Show more ({rows.length - shown})
              </Button>
            )}
            <p className="text-xs text-muted-foreground">{rows.length === data.length ? `${data.length} files` : `${rows.length} of ${data.length} files`}</p>
          </div>
        </>
      )}

      {(chosen.length > 0 || deleting > 0) && (
        <>
          <div className="h-20" aria-hidden />
          <div className="fixed inset-x-0 bottom-0 z-20 border-t bg-card/95 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur lg:start-64">
            <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-end gap-2 px-1 sm:px-3 lg:px-5">
              <span className="me-auto text-sm font-medium">{deleting > 0 ? `Deleting, ${deleting} left…` : `${chosen.length} chosen`}</span>
              {rows.length > chosen.length && (
                <Button type="button" variant="ghost" size="sm" disabled={deleting > 0} onClick={() => setPicked(new Set(rows.map((m) => m.id)))}>
                  Choose all {rows.length}
                </Button>
              )}
              <Button type="button" variant="ghost" size="sm" disabled={deleting > 0} onClick={() => setPicked(new Set())}>
                <X className="me-1 h-4 w-4" /> Clear
              </Button>
              <Button type="button" variant="destructive" size="sm" disabled={deleting > 0 || !chosen.length} onClick={() => remove(chosen)}>
                {deleting > 0 ? <Loader2 className="me-1.5 h-4 w-4 animate-spin" /> : <Trash2 className="me-1.5 h-4 w-4" />} Delete
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
