"use client";

import { useRef, useState } from "react";
import { Check, Copy, Film, Loader2, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { AdminHeader, EmptyState, ErrorBox, LoadingRows, api, errorMessage, uploadFile, useApi } from "@/components/admin/kit";

type Media = { id: string; url: string; name: string; mime: string; size: number; createdAt: string };

export default function MediaPage() {
  const { data, loading, error, reload } = useApi<Media[]>("/api/admin/media");
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);

  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    let ok = 0;
    for (const f of Array.from(files)) {
      try {
        await uploadFile(f);
        ok += 1;
      } catch (e) {
        toast.error(`${f.name}: ${errorMessage(e)}`);
      }
    }
    setBusy(false);
    if (input.current) input.current.value = "";
    if (ok) toast.success(`${ok} file(s) uploaded`);
    reload();
  }

  return (
    <div>
      <AdminHeader
        title="Media library"
        description="Photos and videos you uploaded. Photos are resized and converted to WebP automatically so pages load fast. The original website photos live in /media and are not listed here."
        actions={
          <Button onClick={() => input.current?.click()} disabled={busy}>
            {busy ? <Loader2 className="me-1.5 h-4 w-4 animate-spin" /> : <Upload className="me-1.5 h-4 w-4" />} Upload
          </Button>
        }
      />
      <input ref={input} type="file" accept="image/*,video/mp4,video/webm" multiple hidden onChange={(e) => onFiles(e.target.files)} />
      {error ? (
        <ErrorBox message={error} onRetry={reload} />
      ) : loading && !data ? (
        <LoadingRows rows={4} />
      ) : !data?.length ? (
        <EmptyState title="No uploads yet" text="Upload photos here, or straight from any photo field." />
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {data.map((m) => (
            <li key={m.id} className="overflow-hidden rounded-xl border bg-card shadow-sm">
              {m.mime.startsWith("video/") ? (
                <div className="flex aspect-square items-center justify-center bg-muted">
                  <Film className="h-10 w-10 text-muted-foreground" />
                </div>
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={m.url} alt="" className="aspect-square w-full object-cover" loading="lazy" />
              )}
              <div className="p-2">
                <p className="truncate text-xs font-medium" title={m.name}>
                  {m.name}
                </p>
                <p className="text-[11px] text-muted-foreground">{(m.size / 1024).toFixed(0)} KB</p>
                <div className="mt-1 flex justify-between">
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="h-8 px-2"
                    onClick={() => {
                      navigator.clipboard.writeText(m.url);
                      setCopied(m.id);
                      setTimeout(() => setCopied(null), 1500);
                    }}
                  >
                    {copied === m.id ? <Check className="me-1 h-3.5 w-3.5" /> : <Copy className="me-1 h-3.5 w-3.5" />} Path
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8 text-red-600"
                    aria-label={`Delete ${m.name}`}
                    onClick={async () => {
                      if (!window.confirm("Delete this file? Pages that still use it will show an empty image.")) return;
                      try {
                        await api(`/api/admin/media/${m.id}`, { method: "DELETE" });
                        toast.success("Deleted");
                        reload();
                      } catch (e) {
                        toast.error(errorMessage(e));
                      }
                    }}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
