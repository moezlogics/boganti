"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { toast } from "sonner";

/**
 * Uploads for the admin: any number of files at once. Three go up at the same
 * time, big photos are made smaller in the browser first, a dropped connection
 * is retried, and finished files are handed over in the order they were chosen.
 */

/* ---------------------------------------------- Files on their way, across the page */

let running = 0;
const listeners = new Set<() => void>();
function count(d: number) {
  running += d;
  listeners.forEach((f) => f());
}
/** Number of files still uploading. Forms wait for it, so no photo is lost by saving too early. */
export function useUploadsRunning() {
  return useSyncExternalStore(
    (f) => {
      listeners.add(f);
      return () => listeners.delete(f);
    },
    () => running,
    () => 0,
  );
}

/* ---------------------------------------------- One file */

export type Uploaded = { id: string; url: string; name: string; mime: string };

const MAX_SIDE = 2400;
let shrinking: Promise<unknown> = Promise.resolve();

/** Photos straight from a phone are 5–15 MB; the website never needs more than 2400 px. One at a time, to spare the phone's memory. */
function shrink(file: File): Promise<Blob> {
  const heic = /\.(heic|heif)$/i.test(file.name) || /hei[cf]/i.test(file.type);
  const photo = /^image\/(jpeg|png|webp|avif)$/i.test(file.type);
  if (!heic && !(photo && file.size > 1.5 * 1024 * 1024)) return Promise.resolve(file);
  const job = shrinking.then(async (): Promise<Blob> => {
    let bitmap: ImageBitmap | null = null;
    try {
      bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
      const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(bitmap.width * scale);
      canvas.height = Math.round(bitmap.height * scale);
      const ctx = canvas.getContext("2d");
      if (!ctx) return file;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const make = (type: string) => new Promise<Blob | null>((r) => canvas.toBlob(r, type, 0.92));
      let out = await make("image/webp");
      // Safari cannot write WebP. JPG has no see-through areas, so a PNG goes up as it is.
      if (out?.type !== "image/webp") out = file.type === "image/png" ? null : await make("image/jpeg");
      canvas.width = canvas.height = 0;
      return out && (heic || out.size < file.size) ? out : file;
    } catch {
      return file; // This browser cannot open it; the server decides.
    } finally {
      bitmap?.close();
    }
  });
  shrinking = job;
  return job;
}

class SendError extends Error {
  retry: boolean;
  constructor(message: string, retry = false) {
    super(message);
    this.retry = retry;
  }
}

function send(body: Blob, name: string, onProgress: (share: number) => void): Promise<Uploaded> {
  return new Promise((resolve, reject) => {
    const form = new FormData();
    form.append("file", body, name);
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/admin/media");
    xhr.responseType = "text";
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
    xhr.onerror = () => reject(new SendError("The connection dropped.", true));
    xhr.onload = () => {
      let json: { data?: Uploaded; error?: string } | null = null;
      try {
        json = JSON.parse(xhr.responseText);
      } catch {}
      if (xhr.status >= 200 && xhr.status < 300 && json?.data) return resolve(json.data);
      if (xhr.status === 401) return reject(new SendError("You were signed out. Sign in again in a new tab, then press Try again."));
      if (xhr.status === 413) return reject(new SendError("This file is too big for the server."));
      if (json?.error) return reject(new SendError(json.error));
      reject(new SendError(`The server did not answer (${xhr.status}).`, true));
    };
    xhr.send(form);
  });
}

async function upload(file: File, onProgress: (share: number) => void) {
  const body = await shrink(file);
  for (let attempt = 1; ; attempt++) {
    try {
      return await send(body, file.name, onProgress);
    } catch (e) {
      if (!(e instanceof SendError) || !e.retry || attempt === 3) throw e;
      onProgress(0);
      await new Promise((r) => setTimeout(r, 1000 * attempt));
    }
  }
}

/* ---------------------------------------------- Many files */

export type UploadItem = {
  key: number;
  file: File;
  state: "waiting" | "uploading" | "done" | "error";
  progress: number;
  error?: string;
  result?: Uploaded;
};

const PARALLEL = 3;
let active = 0;
const waiting: (() => void)[] = [];
async function slot<T>(run: () => Promise<T>): Promise<T> {
  if (active >= PARALLEL) await new Promise<void>((r) => waiting.push(r));
  active++;
  try {
    return await run();
  } finally {
    active--;
    waiting.shift()?.();
  }
}

let nextKey = 1;

/**
 * Queue for one photo or video field. `onDone` gets finished files in the order
 * they were chosen; failed ones stay in `items` with a reason and can be retried.
 */
export function useUploads(onDone: (files: Uploaded[]) => void, kind: "image" | "video" | "any" = "image") {
  const [items, setItems] = useState<UploadItem[]>([]);
  const list = useRef<UploadItem[]>([]);
  const done = useRef(onDone);
  done.current = onDone;
  const tally = useRef({ ok: 0, failed: 0 });
  const live = useRef(true);
  useEffect(() => {
    live.current = true;
    return () => {
      live.current = false;
    };
  }, []);

  const show = () => live.current && setItems([...list.current]);
  const change = (key: number, patch: Partial<UploadItem>) => {
    list.current = list.current.map((i) => (i.key === key ? { ...i, ...patch } : i));
    show();
  };

  /** Hands over everything finished up to the first file that is still on its way. */
  const settle = useCallback(() => {
    const ready: UploadItem[] = [];
    for (const i of list.current) {
      if (i.state === "waiting" || i.state === "uploading") break;
      if (i.state === "done") ready.push(i);
    }
    if (ready.length) {
      list.current = list.current.filter((i) => !ready.includes(i));
      tally.current.ok += ready.length;
      done.current(ready.map((i) => i.result!));
      show();
    }
    if (!list.current.some((i) => i.state === "waiting" || i.state === "uploading")) {
      const { ok, failed } = tally.current;
      tally.current = { ok: 0, failed: 0 };
      if (failed) toast.error(`${failed} ${failed === 1 ? "file" : "files"} could not be uploaded${ok ? `, ${ok} uploaded` : ""}. The reason is shown next to it.`);
      else if (ok) toast.success(ok === 1 ? "Uploaded" : `${ok} files uploaded`);
    }
  }, []);

  const start = useCallback(
    (item: UploadItem) => {
      count(1);
      slot(async () => {
        if (!list.current.some((i) => i.key === item.key)) return; // cancelled while waiting
        change(item.key, { state: "uploading", progress: 0, error: undefined });
        try {
          const result = await upload(item.file, (p) => change(item.key, { progress: p }));
          change(item.key, { state: "done", result });
        } catch (e) {
          tally.current.failed++;
          change(item.key, { state: "error", error: e instanceof Error ? e.message : "Upload failed" });
        }
      }).finally(() => {
        count(-1);
        settle();
      });
    },
    [settle],
  );

  const add = useCallback(
    (files: FileList | File[] | null | undefined) => {
      const all = Array.from(files || []);
      const isVideo = (f: File) => f.type.startsWith("video/") || /\.(mp4|webm|mov|m4v|mkv|avi)$/i.test(f.name);
      const isPhoto = (f: File) => f.type.startsWith("image/") || /\.(jpe?g|jfif|png|webp|avif|gif|heic|heif)$/i.test(f.name);
      const good = all.filter((f) => (kind === "image" ? isPhoto(f) : kind === "video" ? isVideo(f) : isPhoto(f) || isVideo(f)));
      if (good.length < all.length) {
        const n = all.length - good.length;
        toast.error(`${n} ${n === 1 ? "file was" : "files were"} left out: only ${kind === "video" ? "videos" : kind === "image" ? "photos" : "photos and videos"} can be added here.`);
      }
      const fresh = good.map((file): UploadItem => ({ key: nextKey++, file, state: "waiting", progress: 0 }));
      list.current = [...list.current, ...fresh];
      show();
      fresh.forEach(start);
    },
    [kind, start],
  );

  const retry = useCallback(
    (key?: number) => {
      const failed = list.current.filter((i) => i.state === "error" && (key === undefined || i.key === key));
      // Retried files go to the end, behind those already on their way.
      const again = failed.map((i): UploadItem => ({ ...i, state: "waiting", progress: 0, error: undefined }));
      list.current = [...list.current.filter((i) => !failed.includes(i)), ...again];
      show();
      again.forEach(start);
    },
    [start],
  );

  /** Takes a failed or still waiting file off the list. */
  const dismiss = useCallback(
    (key: number) => {
      const item = list.current.find((i) => i.key === key);
      if (!item || item.state === "uploading") return;
      list.current = list.current.filter((i) => i.key !== key);
      show();
      settle();
    },
    [settle],
  );

  return { items, add, retry, dismiss, busy: items.some((i) => i.state === "waiting" || i.state === "uploading") };
}
