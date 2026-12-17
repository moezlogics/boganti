"use client";

import { useEffect, useState } from "react";
import { Languages, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { getArabicTranslator, translateField, translatorStatus, type FieldType } from "@/lib/browser-translator";

export type TranslateJob = { key: string; type: FieldType; en: unknown };

/**
 * "Fill empty Arabic with machine translation" button. Runs in the admin's
 * own browser (Chrome's built-in translator, free, on-device). The result is
 * a draft: the admin reviews it and presses Save.
 */
export function AutoTranslateButton({ jobs, onResult }: { jobs: () => TranslateJob[]; onResult: (values: Record<string, unknown>) => void }) {
  const [status, setStatus] = useState<string>("checking");
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState("");

  useEffect(() => {
    let live = true;
    translatorStatus().then((s) => live && setStatus(s));
    return () => {
      live = false;
    };
  }, []);

  const unsupported = status === "unsupported" || status === "unavailable";

  async function run() {
    const list = jobs();
    if (!list.length) {
      toast.info("Every Arabic field already has text.");
      return;
    }
    setBusy(true);
    // Must be the first await after the click (Chrome only downloads the model after a user gesture).
    const translator = getArabicTranslator((f) => setProgress(`Downloading translator… ${Math.round(f * 100)}%`));
    try {
      const t = await translator;
      const out: Record<string, unknown> = {};
      let i = 0;
      for (const job of list) {
        i += 1;
        setProgress(`Translating ${i} of ${list.length}…`);
        const v = await translateField(t, job.type, job.en);
        if (v !== undefined && v !== "") out[job.key] = v;
      }
      onResult(out);
      toast.success(`${Object.keys(out).length} field(s) translated. Check them, then Save.`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Translation failed");
    } finally {
      setBusy(false);
      setProgress("");
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button type="button" variant="outline" size="sm" onClick={run} disabled={busy || unsupported || status === "checking"} title={unsupported ? "Needs Google Chrome 138 or newer on a computer" : undefined}>
        {busy ? <Loader2 className="me-1.5 h-4 w-4 animate-spin" /> : <Languages className="me-1.5 h-4 w-4" />}
        Fill empty Arabic fields
      </Button>
      <span className="text-xs text-muted-foreground">{busy ? progress : unsupported ? "Machine translation needs desktop Chrome 138+. You can still type Arabic by hand." : "Free machine translation in your browser — review before saving."}</span>
    </div>
  );
}
