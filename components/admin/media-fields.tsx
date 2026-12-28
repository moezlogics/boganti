"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, ArrowRight, Check, Film, ImageOff, ImagePlus, Library, Loader2, RotateCcw, Star, Trash2, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { IMAGE_ACCEPT, VIDEO_ACCEPT, cleanMediaPath, isSitePath, thumb } from "@/lib/media-path";
import { EmptyState, ErrorBox, LoadingRows, useApi } from "./kit";
import { useUploads, type UploadItem, type Uploaded } from "./uploads";

/* ------------------------------------------------------------------ Small parts */

/** Photo preview: a small copy of the photo, or a sign when the file no longer exists. */
export function Thumb({ src, className, fit = "cover" }: { src: string; className?: string; fit?: "cover" | "contain" }) {
  const [broken, setBroken] = useState(false);
  useEffect(() => setBroken(false), [src]);
  if (broken)
    return (
      <span className={cn("flex h-full w-full flex-col items-center justify-center gap-1 bg-red-50 p-1 text-center text-[11px] text-red-700", className)}>
        <ImageOff className="h-5 w-5" aria-hidden /> Photo not found
      </span>
    );
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={thumb(src)} alt="" draggable={false} loading="lazy" decoding="async" onError={() => setBroken(true)} className={cn("h-full w-full", fit === "cover" ? "object-cover" : "object-contain", className)} />;
}

/** Files on their way or failed, each with its reason and a retry button. */
export function UploadList({ items, onRetry, onDismiss }: { items: UploadItem[]; onRetry: (key?: number) => void; onDismiss: (key: number) => void }) {
  if (!items.length) return null;
  const failed = items.filter((i) => i.state === "error");
  const going = items.length - failed.length;
  return (
    <div className="rounded-lg border bg-muted/40 p-3 text-sm" role="status" aria-live="polite">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-medium">
          {going > 0 && (
            <>
              <Loader2 className="me-1.5 inline h-4 w-4 animate-spin" />
              Uploading, {going} left
            </>
          )}
          {going > 0 && failed.length > 0 && " · "}
          {failed.length > 0 && <span className="text-red-700">{failed.length} not uploaded</span>}
        </p>
        {failed.length > 1 && (
          <Button type="button" size="sm" variant="outline" onClick={() => onRetry()}>
            <RotateCcw className="me-1.5 h-4 w-4" /> Try all again
          </Button>
        )}
      </div>
      <ul className="mt-2 max-h-56 space-y-1.5 overflow-y-auto">
        {[...failed, ...items.filter((i) => i.state !== "error")].map((i) => (
          <li key={i.key} className={cn("rounded-md border bg-background px-2.5 py-1.5", i.state === "error" && "border-red-200 bg-red-50")}>
            <div className="flex items-center gap-2">
              <span className="min-w-0 flex-1 truncate text-xs">{i.file.name}</span>
              {i.state === "error" ? (
                <button type="button" onClick={() => onRetry(i.key)} className="shrink-0 px-1 py-1 text-xs font-medium underline">
                  Try again
                </button>
              ) : (
                <span className="shrink-0 text-xs tabular-nums text-muted-foreground">{i.state === "waiting" ? "waiting" : i.progress < 1 && i.state === "uploading" ? `${Math.round(i.progress * 100)}%` : "saving…"}</span>
              )}
              {i.state !== "uploading" && i.state !== "done" && (
                <button type="button" onClick={() => onDismiss(i.key)} className="shrink-0 rounded p-1 hover:bg-accent" aria-label={`Take ${i.file.name} off the list`}>
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
            {i.state === "error" ? (
              <p className="text-xs text-red-700">{i.error}</p>
            ) : (
              <span className="mt-1 block h-1 overflow-hidden rounded-full bg-muted">
                <span className="block h-full rounded-full bg-gold transition-[width]" style={{ width: `${i.state === "waiting" ? 0 : Math.max(4, i.progress * 100)}%` }} />
              </span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Lets files be dropped on an element. Dragging a photo that is already in the list is not a file drop. */
export function useFileDrop(onFiles: (files: FileList) => void) {
  const [over, setOver] = useState(false);
  const isFiles = (e: React.DragEvent) => e.dataTransfer.types.includes("Files");
  return {
    over,
    props: {
      onDragOver: (e: React.DragEvent) => {
        if (!isFiles(e)) return;
        e.preventDefault();
        setOver(true);
      },
      onDragLeave: (e: React.DragEvent) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(false);
      },
      onDrop: (e: React.DragEvent) => {
        if (!isFiles(e)) return;
        e.preventDefault();
        setOver(false);
        onFiles(e.dataTransfer.files);
      },
    },
  };
}

/* ------------------------------------------------------------------ Library */

type MediaRow = { id: string; url: string; name: string; mime: string };
const STEP = 60;

type PickerProps = { open: boolean; onClose: () => void; onPick: (urls: string[]) => void; kind?: "image" | "video"; multiple?: boolean };

/** Window with every uploaded file. With `multiple`, any number of photos is ticked and added together. */
export function MediaPicker(props: PickerProps) {
  // Mounted only while open, and directly under <body>: inside the page a blurred toolbar would squeeze it.
  return props.open ? createPortal(<PickerWindow {...props} />, document.body) : null;
}

function PickerWindow({ onClose, onPick, kind = "image", multiple }: PickerProps) {
  const { data, loading, error, reload } = useApi<MediaRow[]>("/api/admin/media");
  const [q, setQ] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [shown, setShown] = useState(STEP);
  const input = useRef<HTMLInputElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const up = useUploads((files) => {
    if (!multiple) {
      onPick([files[0].url]);
      onClose();
      return;
    }
    setPicked((p) => [...p, ...files.map((f) => f.url)]);
    reload();
  }, kind);
  const drop = useFileDrop((f) => up.add(multiple ? f : [f[0]]));

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    const scroll = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    box.current?.focus();
    return () => {
      document.body.style.overflow = scroll;
      before?.focus?.();
    };
  }, []);

  const term = q.trim().toLowerCase();
  const rows = useMemo(() => (data || []).filter((m) => m.mime.startsWith(`${kind}/`) && (!term || m.name.toLowerCase().includes(term))), [data, kind, term]);
  const pick = (url: string) => {
    if (multiple) setPicked((p) => (p.includes(url) ? p.filter((x) => x !== url) : [...p, url]));
    else {
      onPick([url]);
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-[90] flex items-end justify-center bg-black/50 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Media library"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === "Escape") onClose();
      }}
    >
      <div ref={box} tabIndex={-1} {...drop.props} className={cn("flex h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-t-xl bg-card shadow-xl outline-none sm:h-[85vh] sm:rounded-xl", drop.over && "ring-4 ring-gold")}>
        <div className="flex flex-wrap items-center gap-2 border-b p-3 sm:p-4">
          <p className="me-auto font-semibold">Media library</p>
          <button type="button" onClick={onClose} className="rounded-md p-2 hover:bg-accent sm:order-last" aria-label="Close">
            <X className="h-5 w-5" />
          </button>
          <div className="flex w-full gap-2 sm:w-auto">
            <Input
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setShown(STEP);
              }}
              placeholder="Search by name…"
              aria-label="Search media"
              className="min-w-0 flex-1 sm:w-44"
            />
            <Button type="button" className="shrink-0" onClick={() => input.current?.click()}>
              <Upload className="me-1.5 h-4 w-4" /> Upload
            </Button>
          </div>
          <input
            ref={input}
            type="file"
            accept={kind === "video" ? VIDEO_ACCEPT : IMAGE_ACCEPT}
            multiple={multiple}
            className="hidden"
            onChange={(e) => {
              up.add(e.target.files);
              e.target.value = "";
            }}
          />
        </div>
        <div className="flex-1 space-y-3 overflow-y-auto overscroll-contain p-3 sm:p-4">
          <UploadList items={up.items} onRetry={up.retry} onDismiss={up.dismiss} />
          {error ? (
            <ErrorBox message={error} onRetry={reload} />
          ) : loading && !data ? (
            <LoadingRows rows={3} />
          ) : rows.length === 0 ? (
            <EmptyState title={term ? "No matches" : "Nothing uploaded yet"} text={term ? "Try another name." : "Use “Upload” above to add files."} />
          ) : (
            <>
              <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4 sm:gap-3 md:grid-cols-5">
                {rows.slice(0, shown).map((m) => {
                  const n = picked.indexOf(m.url);
                  return (
                    <li key={m.id}>
                      <button type="button" onClick={() => pick(m.url)} aria-pressed={multiple ? n >= 0 : undefined} title={m.name} className={cn("relative block w-full overflow-hidden rounded-lg border text-start hover:ring-2 hover:ring-gold", n >= 0 && "ring-2 ring-gold")}>
                        <span className="block aspect-square bg-muted">
                          {m.mime.startsWith("video/") ? (
                            <span className="flex h-full items-center justify-center">
                              <Film className="h-8 w-8 text-muted-foreground" />
                            </span>
                          ) : (
                            <Thumb src={m.url} />
                          )}
                        </span>
                        {multiple && <span className={cn("absolute end-1.5 top-1.5 flex h-6 min-w-6 items-center justify-center rounded-full border px-1 text-xs font-bold", n >= 0 ? "border-gold bg-gold text-ink" : "border-white bg-black/30")}>{n >= 0 ? n + 1 : ""}</span>}
                        <span className="block truncate px-2 py-1 text-xs">{m.name}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
              {rows.length > shown && (
                <div className="text-center">
                  <Button type="button" variant="outline" onClick={() => setShown((s) => s + STEP)}>
                    Show more ({rows.length - shown})
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
        {multiple && (
          <div className="flex items-center justify-between gap-3 border-t p-3 sm:px-4">
            <p className="text-sm text-muted-foreground">{picked.length ? `${picked.length} chosen, added in this order` : "Tap the photos you want, in order"}</p>
            <Button
              type="button"
              disabled={!picked.length || up.busy}
              onClick={() => {
                onPick(picked);
                onClose();
              }}
            >
              <Check className="me-1.5 h-4 w-4" /> Add {picked.length || ""} {picked.length === 1 ? "photo" : "photos"}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ One photo or video */

/** The path box: turns pasted links to this website into the stored path and points out links that cannot work. */
function PathInput({ id, value, onChange, placeholder, video }: { id?: string; value: string; onChange: (v: string) => void; placeholder: string; video?: boolean }) {
  const bad = !!value && !isSitePath(cleanMediaPath(value)) && !(video && /^https:\/\//.test(value));
  return (
    <>
      <Input
        id={id}
        value={value}
        dir="ltr"
        onChange={(e) => onChange(e.target.value)}
        onBlur={() => {
          const v = cleanMediaPath(value);
          if (v !== value) onChange(v);
        }}
        placeholder={placeholder}
        aria-invalid={bad || undefined}
      />
      {bad && <p className="text-xs text-red-700">Photos from other websites do not show here. Save the photo to your device and upload it.</p>}
    </>
  );
}

/** One image: preview, path box, upload and library buttons. A photo can also be dropped on it. */
export function ImageField({ value, onChange, id }: { value: string; onChange: (url: string) => void; id?: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [lib, setLib] = useState(false);
  const up = useUploads((files) => onChange(files[files.length - 1].url));
  const drop = useFileDrop((f) => up.add([f[0]]));
  return (
    <div {...drop.props} className={cn("rounded-lg", drop.over && "ring-2 ring-gold ring-offset-4")}>
      <div className="flex items-start gap-3">
        <button type="button" onClick={() => input.current?.click()} aria-label={value ? "Choose another photo" : "Choose a photo"} className="flex h-20 w-24 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-muted sm:w-28">
          {up.busy ? <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /> : value ? <Thumb src={cleanMediaPath(value)} fit="contain" /> : <ImagePlus className="h-6 w-6 text-muted-foreground" aria-hidden />}
        </button>
        <div className="min-w-0 flex-1 space-y-2">
          <PathInput id={id} value={value} onChange={onChange} placeholder="Upload a photo or pick one" />
          <div className="flex flex-wrap gap-2">
            <Button type="button" size="sm" variant="outline" onClick={() => input.current?.click()} disabled={up.busy}>
              <ImagePlus className="me-1.5 h-4 w-4" /> Upload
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
        </div>
      </div>
      <div className={up.items.length ? "mt-2" : undefined}>
        <UploadList items={up.items} onRetry={up.retry} onDismiss={up.dismiss} />
      </div>
      <input
        ref={input}
        type="file"
        accept={IMAGE_ACCEPT}
        hidden
        onChange={(e) => {
          up.add(e.target.files);
          e.target.value = "";
        }}
      />
      <MediaPicker open={lib} onClose={() => setLib(false)} onPick={(urls) => onChange(urls[0])} />
    </div>
  );
}

export function VideoField({ value, onChange, id }: { value: string; onChange: (url: string) => void; id?: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [lib, setLib] = useState(false);
  const up = useUploads((files) => onChange(files[files.length - 1].url), "video");
  return (
    <div className="space-y-2">
      <PathInput id={id} value={value} onChange={onChange} placeholder="Upload a video or pick one" video />
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" variant="outline" onClick={() => input.current?.click()} disabled={up.busy}>
          {up.busy ? <Loader2 className="me-1.5 h-4 w-4 animate-spin" /> : <Film className="me-1.5 h-4 w-4" />}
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
      <UploadList items={up.items} onRetry={up.retry} onDismiss={up.dismiss} />
      {value && <video src={value} className="max-h-40 rounded-lg border" muted controls preload="metadata" />}
      <p className="text-xs text-muted-foreground">Keep videos short and under 10 MB (MP4, H.264) so pages stay fast.</p>
      <input
        ref={input}
        type="file"
        accept={VIDEO_ACCEPT}
        hidden
        onChange={(e) => {
          up.add(e.target.files);
          e.target.value = "";
        }}
      />
      <MediaPicker open={lib} onClose={() => setLib(false)} onPick={(urls) => onChange(urls[0])} kind="video" />
    </div>
  );
}

/* ------------------------------------------------------------------ Many photos */

export type ListUpdate = string[] | ((prev: string[]) => string[]);

/**
 * Many photos: choose or drop any number at once, drag them into order, make
 * one the main photo. Changes are passed on as functions of the current list,
 * so photos that finish uploading never undo a change made meanwhile.
 */
export function ImagesField({ value, onChange }: { value: string[]; onChange: (v: ListUpdate) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [lib, setLib] = useState(false);
  const [drag, setDrag] = useState<number | null>(null);
  const [target, setTarget] = useState<number | null>(null);
  const up = useUploads((files: Uploaded[]) => onChange((prev) => [...prev, ...files.map((f) => f.url)]));
  const drop = useFileDrop(up.add);

  const move = (from: number, to: number) =>
    onChange((prev) => {
      if (from === to || from >= prev.length) return prev;
      const next = [...prev];
      const [x] = next.splice(from, 1);
      next.splice(to, 0, x);
      return next;
    });
  const remove = (i: number) => {
    const src = value[i];
    onChange((prev) => prev.filter((_, j) => j !== i));
    toast("Photo removed from the list", {
      action: { label: "Undo", onClick: () => onChange((prev) => [...prev.slice(0, i), src, ...prev.slice(i)]) },
    });
  };
  const small = "h-9 w-9 sm:h-8 sm:w-8";

  return (
    <div className="space-y-3">
      {value.length > 0 && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
            <span>
              {value.length} {value.length === 1 ? "photo" : "photos"}
              {value.length > 1 && <span className="hidden sm:inline"> · drag to change the order</span>}
            </span>
            {value.length > 1 && (
              <button
                type="button"
                className="px-1 py-1 font-medium text-red-600 hover:underline"
                onClick={() => {
                  const all = value;
                  onChange([]);
                  toast(`${all.length} photos removed from the list`, { action: { label: "Undo", onClick: () => onChange((prev) => [...all, ...prev]) } });
                }}
              >
                Remove all
              </button>
            )}
          </div>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {value.map((src, i) => (
              <li
                key={`${src}-${value.slice(0, i).filter((x) => x === src).length}`}
                draggable
                onDragStart={(e) => {
                  setDrag(i);
                  e.dataTransfer.effectAllowed = "move";
                  e.dataTransfer.setData("text/plain", String(i));
                }}
                onDragEnd={() => {
                  setDrag(null);
                  setTarget(null);
                }}
                onDragOver={(e) => {
                  if (drag === null) return;
                  e.preventDefault();
                  if (target !== i) setTarget(i);
                }}
                onDrop={(e) => {
                  if (drag === null) return;
                  e.preventDefault();
                  move(drag, i);
                }}
                className={cn("cursor-grab overflow-hidden rounded-lg border bg-card active:cursor-grabbing", drag === i && "opacity-40", target === i && drag !== null && drag !== i && "ring-2 ring-gold")}
              >
                <div className="relative aspect-[4/3] bg-muted">
                  <Thumb src={src} />
                  <span className="absolute start-1.5 top-1.5 rounded bg-black/70 px-1.5 py-0.5 text-[10px] font-semibold text-white">{i === 0 ? "Main" : i + 1}</span>
                </div>
                <div className="flex items-center justify-between p-0.5">
                  <Button type="button" size="icon" variant="ghost" className={small} disabled={i === 0} onClick={() => move(i, i - 1)} aria-label={`Move photo ${i + 1} earlier`} title="Move earlier">
                    <ArrowLeft className="h-4 w-4" />
                  </Button>
                  <Button type="button" size="icon" variant="ghost" className={small} disabled={i === value.length - 1} onClick={() => move(i, i + 1)} aria-label={`Move photo ${i + 1} later`} title="Move later">
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                  <Button type="button" size="icon" variant="ghost" className={small} disabled={i === 0} onClick={() => move(i, 0)} aria-label={`Make photo ${i + 1} the main photo`} title="Make this the main photo">
                    <Star className={cn("h-4 w-4", i === 0 && "fill-gold text-gold")} />
                  </Button>
                  <Button type="button" size="icon" variant="ghost" className={cn(small, "text-red-600")} onClick={() => remove(i)} aria-label={`Remove photo ${i + 1}`} title="Remove">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
      <UploadList items={up.items} onRetry={up.retry} onDismiss={up.dismiss} />
      <div {...drop.props} className={cn("flex flex-col items-center gap-3 rounded-lg border border-dashed p-4 text-center", drop.over ? "border-gold bg-gold/10" : "bg-muted/30")}>
        <div className="flex flex-wrap justify-center gap-2">
          <Button type="button" onClick={() => input.current?.click()}>
            <ImagePlus className="me-1.5 h-4 w-4" /> Upload photos
          </Button>
          <Button type="button" variant="outline" onClick={() => setLib(true)}>
            <Library className="me-1.5 h-4 w-4" /> From library
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          Choose many photos at once<span className="hidden sm:inline">, or drop them here</span>. JPG, PNG or WebP; large photos are made smaller by themselves.
        </p>
      </div>
      <input
        ref={input}
        type="file"
        accept={IMAGE_ACCEPT}
        multiple
        hidden
        onChange={(e) => {
          up.add(e.target.files);
          e.target.value = "";
        }}
      />
      <MediaPicker
        open={lib}
        multiple
        onClose={() => setLib(false)}
        onPick={(urls) => {
          const fresh = urls.filter((u) => !value.includes(u));
          if (fresh.length < urls.length) toast.info(`${urls.length - fresh.length} already in the list, not added twice.`);
          if (fresh.length) onChange((prev) => [...prev, ...fresh]);
        }}
      />
    </div>
  );
}
