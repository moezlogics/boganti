"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Copy, Loader2, Mail, Phone, Search, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { LEAD_STATUSES, LEAD_TYPES } from "@/lib/placements";
import { AdminHeader, EmptyState, ErrorBox, LoadingRows, api, errorMessage, inputClass } from "@/components/admin/kit";
import { useUnsaved } from "@/components/admin/use-unsaved";
import { LEAD_STATUS_LABEL, LeadBadge, leadTypeLabel } from "@/components/admin/lead-labels";
import { SocialIcon } from "@/components/site/SocialIcon";

type Lead = {
  id: string;
  type: string;
  status: string;
  name: string;
  phone: string;
  email: string | null;
  nationality: string | null;
  itemLabel: string | null;
  rentalType: string | null;
  startDate: string | null;
  endDate: string | null;
  pickupTime: string | null;
  returnTime: string | null;
  pickupLocation: string | null;
  dropoffLocation: string | null;
  guests: number | null;
  flightNumber: string | null;
  paymentMethod: string | null;
  message: string | null;
  estimate: number | null;
  notes: string | null;
  pageUrl: string | null;
  locale: string;
  createdAt: string;
};
type Result = { rows: Lead[]; total: number; page: number; pages: number; counts: Record<string, number> };

const fmtDate = (d: string | null) => (d ? new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }) : "");
const fmtTime = (d: string) => new Date(d).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Dubai" });
const RENTAL: Record<string, string> = { hourly: "Hourly", daily: "Daily", weekly: "Weekly", "30min": "30 minutes", "60min": "60 minutes", "one-way": "One way", return: "Return" };
const PAY: Record<string, string> = { cash: "Cash", card: "Card", bank: "Bank transfer" };

/** WhatsApp needs the country code: "050 123 4567" is a UAE number, "00971…" is the same as "+971…". */
function waNumber(phone: string) {
  const digits = phone.replace(/[^0-9]/g, "");
  if (phone.trim().startsWith("+")) return digits;
  if (digits.startsWith("00")) return digits.slice(2);
  if (digits.startsWith("0")) return `971${digits.slice(1)}`;
  return /^5\d{8}$/.test(digits) ? `971${digits}` : digits;
}

function waHref(lead: Lead) {
  const digits = waNumber(lead.phone);
  const first = lead.name.split(" ")[0];
  const text = `Hello ${first}, this is Boganti about your ${lead.itemLabel || leadTypeLabel(lead.type).toLowerCase()} request${lead.startDate ? ` for ${fmtDate(lead.startDate)}` : ""}.`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

function Inbox() {
  const router = useRouter();
  const params = useSearchParams();
  const status = params.get("status") || "";
  const type = params.get("type") || "";
  const page = Number(params.get("page")) || 1;
  const [q, setQ] = useState(params.get("q") || "");
  const [data, setData] = useState<Result | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [openId, setOpenId] = useState<string | null>(params.get("open"));

  const url = useMemo(() => {
    const u = new URLSearchParams();
    if (status) u.set("status", status);
    if (type) u.set("type", type);
    if (params.get("q")) u.set("q", params.get("q")!);
    if (page > 1) u.set("page", String(page));
    return `/api/admin/leads?${u}`;
  }, [status, type, page, params]);

  async function load() {
    setLoading(true);
    try {
      setData(await api<Result>(url));
      setError(null);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url]);

  const go = (patch: Record<string, string>) => {
    const u = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(patch)) (v ? u.set(k, v) : u.delete(k));
    if (!("page" in patch)) u.delete("page");
    u.delete("open");
    router.replace(`/admin/leads?${u}`);
  };

  const open = data?.rows.find((r) => r.id === openId) ?? null;

  async function update(lead: Lead, body: { status?: string; notes?: string | null }) {
    try {
      const row = await api<Lead>(`/api/admin/leads/${lead.id}`, { method: "PATCH", body });
      setData((d) => {
        if (!d) return d;
        const counts = { ...d.counts };
        if (lead.status !== row.status) {
          counts[lead.status] = Math.max(0, (counts[lead.status] ?? 0) - 1);
          counts[row.status] = (counts[row.status] ?? 0) + 1;
        }
        return { ...d, counts, rows: d.rows.map((r) => (r.id === row.id ? { ...r, ...row } : r)) };
      });
      toast.success(body.status ? `Marked as ${LEAD_STATUS_LABEL[body.status].toLowerCase()}` : "Notes saved");
      router.refresh();
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  async function remove(lead: Lead) {
    if (!window.confirm(`Delete the request from ${lead.name}? This cannot be undone.`)) return;
    try {
      await api(`/api/admin/leads/${lead.id}`, { method: "DELETE" });
      setOpenId(null);
      toast.success("Deleted");
      load();
      router.refresh();
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  const all = data ? Object.entries(data.counts).filter(([k]) => k !== "SPAM").reduce((a, [, n]) => a + n, 0) : 0;

  return (
    <div>
      <AdminHeader title="Booking requests" description="Every booking and enquiry sent from the website. Reply on WhatsApp, then set the status so the team knows where each one stands." />

      <div className="mb-3 flex gap-1.5 overflow-x-auto pb-1">
        {[["", `All (${all})`], ...LEAD_STATUSES.map((s) => [s, `${LEAD_STATUS_LABEL[s]} (${data?.counts[s] ?? 0})`])].map(([s, label]) => (
          <button key={s} type="button" onClick={() => go({ status: s })} className={cn("shrink-0 rounded-full border px-3 py-1.5 text-sm", status === s ? "border-ink bg-ink text-white" : "bg-card hover:bg-accent")}>
            {label}
          </button>
        ))}
      </div>
      <form
        className="mb-4 flex flex-col gap-2 sm:flex-row"
        onSubmit={(e) => {
          e.preventDefault();
          go({ q });
        }}
      >
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, phone, email or vehicle" className="ps-9" aria-label="Search requests" />
        </div>
        <select value={type} onChange={(e) => go({ type: e.target.value })} className={cn(inputClass, "h-10 sm:w-56")} aria-label="Type">
          <option value="">All types</option>
          {LEAD_TYPES.map((t) => (
            <option key={t} value={t}>
              {leadTypeLabel(t)}
            </option>
          ))}
        </select>
      </form>

      {error ? (
        <ErrorBox message={error} onRetry={load} />
      ) : loading && !data ? (
        <LoadingRows rows={6} />
      ) : !data?.rows.length ? (
        <EmptyState title="No requests here" text={status || type || params.get("q") ? "Try another filter." : "Requests appear here as soon as someone books on the website."} />
      ) : (
        <>
          <ul className="divide-y overflow-hidden rounded-xl border bg-card shadow-sm">
            {data.rows.map((l) => (
              <li key={l.id}>
                <button type="button" onClick={() => setOpenId(l.id)} className={cn("flex w-full items-center gap-3 p-3 text-start hover:bg-accent/40 sm:p-4", l.status === "NEW" && "bg-gold/5")}>
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-2 font-medium">
                      <span className="truncate">{l.name}</span>
                      {l.locale === "ar" && <span className="rounded bg-muted px-1.5 text-[10px] font-semibold">AR</span>}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {leadTypeLabel(l.type)}
                      {l.itemLabel ? ` · ${l.itemLabel}` : ""}
                      {l.startDate ? ` · ${fmtDate(l.startDate)}` : ""}
                    </p>
                  </div>
                  <div className="hidden text-end text-xs text-muted-foreground sm:block">
                    <p>{fmtTime(l.createdAt)}</p>
                    {l.estimate ? <p className="font-medium text-foreground">AED {l.estimate.toLocaleString("en-US")}</p> : null}
                  </div>
                  <LeadBadge status={l.status} />
                </button>
              </li>
            ))}
          </ul>
          {data.pages > 1 && (
            <div className="mt-4 flex items-center justify-center gap-2">
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => go({ page: String(page - 1) })}>
                Previous
              </Button>
              <span className="text-sm text-muted-foreground">
                Page {page} of {data.pages}
              </span>
              <Button variant="outline" size="sm" disabled={page >= data.pages} onClick={() => go({ page: String(page + 1) })}>
                Next
              </Button>
            </div>
          )}
        </>
      )}

      {open && <LeadDrawer lead={open} onClose={() => setOpenId(null)} onUpdate={update} onDelete={remove} />}
    </div>
  );
}

function LeadDrawer({ lead, onClose, onUpdate, onDelete }: { lead: Lead; onClose: () => void; onUpdate: (l: Lead, b: { status?: string; notes?: string | null }) => Promise<void>; onDelete: (l: Lead) => void }) {
  const [notes, setNotes] = useState(lead.notes || "");
  const [saving, setSaving] = useState(false);
  useEffect(() => setNotes(lead.notes || ""), [lead.id, lead.notes]);
  const unsaved = notes !== (lead.notes || "");
  useUnsaved(unsaved);
  const close = () => (!unsaved || window.confirm("The note is not saved. Close without saving it?")) && onClose();
  const closeRef = useRef(close);
  closeRef.current = close;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeRef.current();
    const scroll = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = scroll;
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  const rows: [string, string | null][] = [
    ["Type", leadTypeLabel(lead.type)],
    ["Item", lead.itemLabel],
    ["Rental", lead.rentalType ? RENTAL[lead.rentalType] || lead.rentalType : null],
    ["Date", [fmtDate(lead.startDate), lead.endDate ? `to ${fmtDate(lead.endDate)}` : ""].filter(Boolean).join(" ") || null],
    ["Time", [lead.pickupTime, lead.returnTime ? `to ${lead.returnTime}` : ""].filter(Boolean).join(" ") || null],
    ["Pickup", lead.pickupLocation],
    ["Drop-off", lead.dropoffLocation],
    ["Guests", lead.guests ? String(lead.guests) : null],
    ["Flight", lead.flightNumber],
    ["Payment", lead.paymentMethod ? PAY[lead.paymentMethod] || lead.paymentMethod : null],
    ["Estimate", lead.estimate ? `AED ${lead.estimate.toLocaleString("en-US")}` : null],
    ["Nationality", lead.nationality],
    ["Language", lead.locale === "ar" ? "Arabic" : "English"],
    ["Sent", fmtTime(lead.createdAt)],
    ["From page", lead.pageUrl],
  ];

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label={`Request from ${lead.name}`}>
      <div className="absolute inset-0 bg-black/40" onClick={close} />
      <div className="absolute inset-y-0 end-0 flex w-full max-w-lg flex-col bg-card shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b p-5">
          <div className="min-w-0">
            <p className="truncate text-lg font-semibold">{lead.name}</p>
            <p className="text-sm text-muted-foreground" dir="ltr">
              {lead.phone}
            </p>
          </div>
          <button type="button" onClick={close} className="rounded-md p-2 hover:bg-accent" aria-label="Close">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          <div className="grid grid-cols-2 gap-2">
            <a href={waHref(lead)} target="_blank" rel="noopener noreferrer" className="btn-whatsapp py-2.5 text-sm">
              <SocialIcon network="WhatsApp" className="h-4 w-4" /> WhatsApp
            </a>
            <a href={`tel:${lead.phone.replace(/[^0-9+]/g, "")}`} className="btn-dark py-2.5 text-sm">
              <Phone className="h-4 w-4" /> Call
            </a>
            {lead.email && (
              <a href={`mailto:${lead.email}`} className="col-span-2 inline-flex items-center justify-center gap-2 rounded-xl border py-2.5 text-sm hover:bg-accent">
                <Mail className="h-4 w-4" /> {lead.email}
              </a>
            )}
          </div>

          <div>
            <p className="mb-2 text-sm font-medium">Status</p>
            <div className="flex flex-wrap gap-1.5">
              {LEAD_STATUSES.map((s) => (
                <button key={s} type="button" disabled={lead.status === s} onClick={() => onUpdate(lead, { status: s })} className={cn("rounded-full border px-3 py-1.5 text-sm", lead.status === s ? "border-ink bg-ink text-white" : "hover:bg-accent")}>
                  {LEAD_STATUS_LABEL[s]}
                </button>
              ))}
            </div>
          </div>

          <dl className="divide-y rounded-lg border text-sm">
            {rows
              .filter(([, v]) => v)
              .map(([k, v]) => (
                <div key={k} className="flex gap-3 px-3 py-2">
                  <dt className="w-28 shrink-0 text-muted-foreground">{k}</dt>
                  <dd className="min-w-0 flex-1 break-words">{v}</dd>
                </div>
              ))}
          </dl>

          {lead.message && (
            <div>
              <p className="mb-1 text-sm font-medium">Message</p>
              <p className="whitespace-pre-line rounded-lg bg-muted p-3 text-sm">{lead.message}</p>
            </div>
          )}

          <div>
            <label htmlFor="lead-notes" className="mb-1 block text-sm font-medium">
              Team notes (not visible to the customer)
            </label>
            <Textarea id="lead-notes" rows={4} value={notes} onChange={(e) => setNotes(e.target.value)} />
            <Button
              type="button"
              size="sm"
              className="mt-2"
              disabled={saving || !unsaved}
              onClick={async () => {
                setSaving(true);
                await onUpdate(lead, { notes: notes || null });
                setSaving(false);
              }}
            >
              {saving && <Loader2 className="me-1.5 h-4 w-4 animate-spin" />} Save notes
            </Button>
          </div>
        </div>
        <div className="flex items-center justify-between border-t p-4">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={async () => {
              const text = [`Name: ${lead.name}`, `Phone: ${lead.phone}`, lead.email && `Email: ${lead.email}`, ...rows.filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`), lead.message && `Message: ${lead.message}`].filter(Boolean).join("\n");
              try {
                await navigator.clipboard.writeText(text);
                toast.success("Copied");
              } catch {
                toast.error("This browser did not allow copying.");
              }
            }}
          >
            <Copy className="me-1.5 h-4 w-4" /> Copy details
          </Button>
          <Button type="button" variant="ghost" size="sm" className="text-red-600" onClick={() => onDelete(lead)}>
            <Trash2 className="me-1.5 h-4 w-4" /> Delete
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function LeadsPage() {
  return (
    <Suspense fallback={<LoadingRows rows={6} />}>
      <Inbox />
    </Suspense>
  );
}
