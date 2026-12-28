"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { SETTING_DEFAULTS, SETTING_FIELDS, SETTING_GROUPS, type SettingKey, type SettingType } from "@/lib/settings";
import { AdminHeader, ErrorBox, Field, LoadingRows, Panel, SaveBar, Toggle, api, errorMessage, useApi } from "@/components/admin/kit";
import { ImageField } from "@/components/admin/media-fields";
import { useUploadsRunning } from "@/components/admin/uploads";
import { useUnsaved } from "@/components/admin/use-unsaved";

/** Slider for the logo height, with the logo shown at its real size. */
function LogoSize({ id, value, min, max, onChange, logo }: { id: string; value: string; min: number; max: number; onChange: (v: string) => void; logo: string }) {
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-3">
        <input id={id} type="range" min={min} max={max} value={value} onChange={(e) => onChange(e.target.value)} className="h-10 min-w-0 flex-1 accent-gold" />
        <span className="w-14 text-end text-sm font-medium tabular-nums">{value} px</span>
      </div>
      <div className="flex items-center overflow-hidden rounded-lg border bg-white p-2" style={{ minHeight: max + 18 }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={logo} alt="Logo preview at this size" style={{ height: Number(value) }} className="w-auto max-w-full object-contain object-left" />
      </div>
    </div>
  );
}

export default function SettingsPage() {
  const { data, loading, error, reload } = useApi<Record<SettingKey, string>>("/api/admin/settings");
  const [values, setValues] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const edits = useRef(0);
  const uploading = useUploadsRunning() > 0;
  useUnsaved(dirty || uploading);
  useEffect(() => {
    if (data) setValues(data);
  }, [data]);

  async function save() {
    if (busy) return;
    setBusy(true);
    const at = edits.current;
    try {
      await api("/api/admin/settings", { method: "PUT", body: values });
      if (edits.current === at) setDirty(false);
      toast.success("Settings saved");
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (loading && !data) return <LoadingRows rows={8} />;
  const keys = Object.keys(SETTING_FIELDS) as SettingKey[];

  return (
    <div className="pb-24">
      <AdminHeader title="Site settings" description="Contact details, brand colours, social links and tracking. Changes show on the website straight away." />
      <div className="space-y-5">
        {SETTING_GROUPS.map((g) => (
          <Panel key={g.id} title={g.label} description={g.hint}>
            <div className="grid gap-4 sm:grid-cols-2">
              {keys
                .filter((k) => SETTING_FIELDS[k].group === g.id)
                .map((k) => {
                  const f: { label: string; type: SettingType; dir?: "rtl"; min?: number; max?: number } = SETTING_FIELDS[k];
                  const v = values[k] ?? "";
                  const set = (x: string) => {
                    setValues((s) => ({ ...s, [k]: x }));
                    edits.current++;
                    setDirty(true);
                  };
                  const id = `s-${k}`;
                  if (f.type === "boolean") return <Toggle key={k} id={id} checked={v !== "false"} onChange={(c) => set(c ? "true" : "false")} label={f.label} />;
                  return (
                    <Field key={k} label={f.label} htmlFor={id} className={f.type === "image" || f.type === "textarea" ? "sm:col-span-2" : undefined}>
                      {f.type === "image" ? (
                        <ImageField id={id} value={v} onChange={set} />
                      ) : f.type === "size" ? (
                        <LogoSize id={id} value={v || SETTING_DEFAULTS[k]} min={f.min!} max={f.max!} onChange={set} logo={values.SITE_LOGO || SETTING_DEFAULTS.SITE_LOGO} />
                      ) : f.type === "textarea" ? (
                        <Textarea id={id} rows={2} dir={f.dir} value={v} onChange={(e) => set(e.target.value)} />
                      ) : f.type === "color" ? (
                        <div className="flex gap-2">
                          <input type="color" aria-label={`${f.label} picker`} value={/^#[0-9a-f]{6}$/i.test(v) ? v : "#000000"} onChange={(e) => set(e.target.value.toUpperCase())} className="h-10 w-12 cursor-pointer rounded border" />
                          <Input id={id} value={v} onChange={(e) => set(e.target.value)} className="font-mono" />
                        </div>
                      ) : (
                        <Input id={id} type={f.type === "url" ? "url" : "text"} value={v} onChange={(e) => set(e.target.value)} />
                      )}
                    </Field>
                  );
                })}
            </div>
          </Panel>
        ))}
      </div>
      <SaveBar dirty={dirty} saving={busy} label="Save settings" onSave={save} />
    </div>
  );
}
