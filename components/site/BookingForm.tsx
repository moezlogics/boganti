"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { Banknote, Building2, Car, Check, CheckCircle2, ChevronDown, CreditCard, Loader2, Map, Minus, Phone, Plane, Plus, Shield, Zap } from "lucide-react";
import { toast } from "sonner";
import { cn, money } from "@/lib/utils";
import { estimate, type RentalType } from "@/lib/estimate";
import { SocialIcon } from "./SocialIcon";

export type BookingKind = "car" | "buggy" | "package" | "transfer";

export type BookingOption = {
  slug: string;
  label: string;
  sub?: string | null;
  image?: string | null;
  pricePerDay?: number | null;
  pricePerHour?: number | null;
  price30Min?: number | null;
  price60Min?: number | null;
  price?: number | null;
  priceUnit?: string | null;
};

type Props = {
  options: Record<BookingKind, BookingOption[]>;
  airports: { code: string; name: string }[];
  initialKind: BookingKind;
  initialItem?: string | null;
  initialRental?: string | null;
  mediaAddon?: boolean;
  whatsapp: string | null;
  phone: string | null;
  phoneLabel: string;
  side: { secureTitle: string; secureText: string; badges: string[]; helpTitle: string; helpText: string };
  terms: string;
  successTitle: string;
  successText: string;
};

const KINDS: { kind: BookingKind; type: "CAR" | "BUGGY" | "PACKAGE" | "TRANSFER"; icon: typeof Car }[] = [
  { kind: "car", type: "CAR", icon: Car },
  { kind: "buggy", type: "BUGGY", icon: Zap },
  { kind: "package", type: "PACKAGE", icon: Map },
  { kind: "transfer", type: "TRANSFER", icon: Plane },
];

const RENTAL_TYPES: Record<BookingKind, RentalType[]> = {
  car: ["daily", "hourly", "weekly", "monthly"],
  buggy: ["30min", "60min"],
  package: [],
  transfer: ["one-way", "return"],
};

const TIMES = Array.from({ length: 48 }, (_, i) => `${String(Math.floor(i / 2)).padStart(2, "0")}:${i % 2 ? "30" : "00"}`);
const PHONE_RE = /^[+0-9 ()-]{7,24}$/;

const field =
  "h-12 w-full rounded-xl border border-input bg-background px-4 text-[0.95rem] outline-none transition placeholder:text-muted-foreground/70 focus:border-gold focus:ring-2 focus:ring-gold/25 aria-[invalid=true]:border-red-500 aria-[invalid=true]:ring-red-500/20";

const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

function Label({ htmlFor, children, required }: { htmlFor: string; children: React.ReactNode; required?: boolean }) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-medium">
      {children}
      {required && (
        <span className="text-gold-dark" aria-hidden>
          {" "}
          *
        </span>
      )}
    </label>
  );
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-1.5 text-xs font-medium text-red-600" role="alert">
      {message}
    </p>
  );
}

function Card({ id, step, title, done, children }: { id: string; step: number; title: string; done?: boolean; children: React.ReactNode }) {
  return (
    <fieldset id={id} className="min-w-0 rounded-3xl border border-border bg-card p-5 shadow-card md:p-7">
      <legend className="sr-only">{title}</legend>
      <h2 className="mb-5 flex items-center gap-3 font-display text-xl font-semibold" aria-hidden>
        <span className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-sans text-sm font-bold transition", done ? "bg-green-600 text-white" : "bg-gradient-luxury text-ink")}>
          {done ? <Check className="h-4 w-4" /> : step}
        </span>
        {title}
      </h2>
      {children}
    </fieldset>
  );
}

type ErrorKey = "startDate" | "name" | "phone";

export function BookingForm(props: Props) {
  const t = useTranslations("booking");
  const tc = useTranslations("common");
  const locale = useLocale();
  const [kind, setKind] = useState<BookingKind>(props.initialKind);
  const [item, setItem] = useState<string>(() => (props.options[props.initialKind].some((o) => o.slug === props.initialItem) ? props.initialItem! : ""));
  const [rentalType, setRentalType] = useState<RentalType | "">(() => {
    const list = RENTAL_TYPES[props.initialKind];
    return list.includes(props.initialRental as RentalType) ? (props.initialRental as RentalType) : (list[0] ?? "");
  });
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    nationality: "",
    startDate: "",
    endDate: "",
    pickupTime: "10:00",
    returnTime: "18:00",
    pickupLocation: "",
    dropoffLocation: "",
    guests: "2",
    flightNumber: "",
    paymentMethod: "cash" as "cash" | "card" | "bank",
    message: "",
    company: "",
  });
  const [extrasOpen, setExtrasOpen] = useState(!!props.mediaAddon);
  const [days, setDays] = useState({ today: "", tomorrow: "" });
  const [sending, setSending] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<ErrorKey, string>>>({});
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ wa: string | null } | null>(null);
  const railRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const d = new Date();
    const next = new Date(d);
    next.setDate(d.getDate() + 1);
    setDays({ today: ymd(d), tomorrow: ymd(next) });
    if (props.mediaAddon) setForm((f) => (f.message ? f : { ...f, message: t("mediaAddon") }));
  }, [props.mediaAddon, t]);

  // A visitor who came from a "Book" button sees their choice without scrolling the picker.
  useEffect(() => {
    const rail = railRef.current;
    const el = rail?.querySelector<HTMLElement>('[aria-checked="true"]');
    if (!rail || !el) return;
    const r = rail.getBoundingClientRect();
    const e = el.getBoundingClientRect();
    rail.scrollBy({ left: e.left - r.left - 20, top: e.top - r.top - 8, behavior: "instant" as ScrollBehavior });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const update = (k: keyof typeof form, value: string) => {
    setForm((f) => ({ ...f, [k]: value }));
    if (k in errors) setErrors((e) => ({ ...e, [k]: undefined }));
  };
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => update(k, e.target.value);

  const switchKind = (k: BookingKind) => {
    if (k === kind) return;
    setKind(k);
    setItem("");
    setRentalType(RENTAL_TYPES[k][0] ?? "");
    setError(null);
    railRef.current?.scrollTo({ left: 0, top: 0 });
  };

  const options = props.options[kind];
  const selected = options.find((o) => o.slug === item) ?? null;
  const est = useMemo(
    () =>
      estimate(selected, {
        kind,
        rentalType: rentalType || null,
        startDate: form.startDate,
        endDate: form.endDate,
        pickupTime: form.pickupTime,
        returnTime: form.returnTime,
        guests: Number(form.guests) || 1,
      }),
    [selected, kind, rentalType, form.startDate, form.endDate, form.pickupTime, form.returnTime, form.guests],
  );

  const priceLine = (o: BookingOption) => {
    if (kind === "car") return o.pricePerDay ? `AED ${money(o.pricePerDay)}${tc("perDay")}` : "";
    if (kind === "buggy") return o.price30Min ? `${tc("from")} AED ${money(o.price30Min)}` : "";
    return o.price ? `AED ${money(o.price)}${o.priceUnit ? ` ${o.priceUnit}` : ""}` : "";
  };

  const selectLabel = { car: t("selectVehicle"), buggy: t("selectBuggy"), package: t("selectPackage"), transfer: t("selectTransfer") }[kind];
  const dateLabel = kind === "car" ? t("startDate") : kind === "transfer" ? t("transferDate") : t("tourDate");
  const showEnd = kind === "car" && rentalType !== "hourly";
  const showReturnTime = kind === "car";
  const KindIcon = KINDS.find((k) => k.kind === kind)!.icon;

  const contactDone = form.name.trim().length >= 2 && PHONE_RE.test(form.phone.trim());
  const steps = [
    { id: "bk-step-1", label: t("stepWhat"), done: !!item },
    { id: "bk-step-2", label: t("stepWhen"), done: !!form.startDate },
    { id: "bk-step-3", label: t("stepYou"), done: contactDone },
    { id: "bk-summary", label: t("stepSend"), done: false },
  ];

  function validate() {
    const next: Partial<Record<ErrorKey, string>> = {};
    if (!form.startDate) next.startDate = t("errDate");
    if (form.name.trim().length < 2) next.name = t("errName");
    if (!form.phone.trim()) next.phone = t("errPhone");
    else if (!PHONE_RE.test(form.phone.trim())) next.phone = t("invalidPhone");
    setErrors(next);
    const first = (["startDate", "name", "phone"] as const).find((k) => next[k]);
    if (!first) return true;
    const el = document.getElementById({ startDate: "bk-start", name: "bk-name", phone: "bk-phone" }[first]);
    el?.scrollIntoView({ behavior: "smooth", block: "center" });
    el?.focus({ preventScroll: true });
    return false;
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!validate()) return;
    setSending(true);
    const name = form.name.trim();
    const type = KINDS.find((k) => k.kind === kind)!.type;
    const payload = {
      type,
      item: item || "",
      name,
      phone: form.phone.trim(),
      email: form.email.trim(),
      nationality: form.nationality.trim(),
      rentalType: rentalType || undefined,
      startDate: form.startDate,
      endDate: showEnd ? form.endDate : "",
      pickupTime: form.pickupTime,
      returnTime: showReturnTime ? form.returnTime : "",
      pickupLocation: form.pickupLocation.trim(),
      dropoffLocation: form.dropoffLocation.trim(),
      guests: kind === "car" ? undefined : Number(form.guests) || undefined,
      flightNumber: kind === "transfer" ? form.flightNumber.trim() : "",
      paymentMethod: form.paymentMethod,
      message: form.message.trim(),
      pageUrl: window.location.pathname + window.location.search,
      locale,
      company: form.company,
    };
    try {
      const res = await fetch("/api/leads", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) throw new Error(json?.message || "failed");
      const lines = [
        `${t(`types.${type}`)}: ${selected?.label ?? "-"}`,
        rentalType ? `${t("rentalType")}: ${t(`rental.${rentalType}`)}` : null,
        `${dateLabel}: ${form.startDate}${showEnd && form.endDate ? ` → ${form.endDate}` : ""} ${form.pickupTime}`,
        form.pickupLocation ? `${t("pickupLocation")}: ${form.pickupLocation}` : null,
        kind !== "car" ? `${t("guests")}: ${form.guests}` : null,
        kind === "transfer" && form.flightNumber ? `${t("flightNumber")}: ${form.flightNumber}` : null,
        `${t("fullName")}: ${name}`,
        json?.data?.id ? `Ref: ${String(json.data.id).slice(-8).toUpperCase()}` : null,
      ].filter(Boolean);
      const wa = props.whatsapp ? `https://wa.me/${props.whatsapp}?text=${encodeURIComponent(lines.join("\n"))}` : null;
      setDone({ wa });
      requestAnimationFrame(() => document.getElementById("booking-result")?.scrollIntoView({ behavior: "smooth", block: "center" }));
    } catch {
      setError(tc("error"));
      toast.error(tc("error"));
    } finally {
      setSending(false);
    }
  }

  if (done) {
    return (
      <div id="booking-result" className="mx-auto max-w-xl scroll-mt-28 rounded-3xl border border-gold/40 bg-card p-8 text-center shadow-elegant md:p-12" role="status">
        <CheckCircle2 className="mx-auto h-16 w-16 text-gold" />
        <h2 className="mt-5 font-display text-3xl font-bold">{props.successTitle}</h2>
        <p className="mt-3 text-muted-foreground">{props.successText}</p>
        <div className="mt-8 flex flex-col gap-3">
          {done.wa && (
            <a href={done.wa} target="_blank" rel="noopener noreferrer" className="btn-whatsapp py-3.5">
              <SocialIcon network="WhatsApp" className="h-5 w-5" /> {t("continueWhatsapp")}
            </a>
          )}
          <button
            type="button"
            className="btn-outline-gold py-3"
            onClick={() => {
              setDone(null);
              setItem("");
              setForm((f) => ({ ...f, message: "", startDate: "", endDate: "" }));
            }}
          >
            {t("newBooking")}
          </button>
        </div>
      </div>
    );
  }

  const nameErr = errors.name;
  const phoneErr = errors.phone;
  const dateErr = errors.startDate;

  return (
    <form onSubmit={submit} noValidate className="grid gap-5 md:gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-8">
      <div className="min-w-0 space-y-5 md:space-y-6">
        {/* Progress */}
        <nav aria-label={t("progress")}>
          <ol className="grid grid-cols-4 gap-1 rounded-2xl border border-border bg-card p-1.5 shadow-card">
            {steps.map((s, i) => (
              <li key={s.id}>
                <a
                  href={`#${s.id}`}
                  className="flex flex-col items-center gap-1 rounded-xl px-1 py-2 text-[11px] font-medium text-muted-foreground transition hover:bg-muted sm:flex-row sm:justify-center sm:gap-2 sm:text-sm"
                >
                  <span className={cn("grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-bold", s.done ? "bg-green-600 text-white" : "bg-muted text-foreground")}>
                    {s.done ? <Check className="h-3.5 w-3.5" /> : i + 1}
                  </span>
                  <span className={cn(s.done && "text-foreground")}>{s.label}</span>
                </a>
              </li>
            ))}
          </ol>
        </nav>

        {/* 1. What */}
        <Card id="bk-step-1" step={1} title={t("whatTitle")} done={!!item}>
          <div className="grid grid-cols-4 gap-2 sm:gap-3" role="radiogroup" aria-label={t("whatTitle")}>
            {KINDS.map(({ kind: k, type, icon: I }) => (
              <button
                key={k}
                type="button"
                role="radio"
                aria-checked={kind === k}
                onClick={() => switchKind(k)}
                className={cn(
                  "flex flex-col items-center gap-1.5 rounded-2xl border-2 px-1 py-3 text-center text-[11px] font-semibold leading-tight transition active:scale-[0.97] sm:gap-2 sm:p-4 sm:text-sm",
                  kind === k ? "border-gold bg-gold/10 text-foreground" : "border-border hover:border-gold/50",
                )}
              >
                <I className={cn("h-5 w-5 sm:h-6 sm:w-6", kind === k ? "text-gold-dark" : "text-muted-foreground")} />
                {t(`types.${type}`)}
              </button>
            ))}
          </div>

          <div className="mt-6">
            <p className="mb-2 flex items-center justify-between gap-2 text-sm font-medium">
              <span id="bk-item-label">{selectLabel}</span>
              <span className="text-xs font-normal text-muted-foreground" aria-hidden>
                {options.length}
              </span>
            </p>
            <div
              ref={railRef}
              role="radiogroup"
              aria-labelledby="bk-item-label"
              className="no-scrollbar -mx-5 flex snap-x snap-mandatory scroll-px-5 gap-3 overflow-x-auto px-5 pb-2 md:mx-0 md:grid md:max-h-[440px] md:grid-cols-3 md:snap-none md:overflow-y-auto md:overflow-x-hidden md:px-0.5 md:pb-1 md:pt-0.5"
            >
              {options.map((o) => {
                const on = item === o.slug;
                return (
                  <button
                    key={o.slug}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    aria-label={[o.label, o.sub, priceLine(o)].filter(Boolean).join(", ")}
                    onClick={() => setItem(on ? "" : o.slug)}
                    className={cn(
                      "relative w-[46%] shrink-0 snap-start overflow-hidden rounded-2xl border-2 bg-background text-start transition active:scale-[0.98] sm:w-[31%] md:w-auto",
                      on ? "border-gold shadow-md ring-2 ring-gold/25" : "border-border hover:border-gold/50",
                    )}
                  >
                    {o.image ? (
                      <span className="relative block aspect-[4/3] bg-muted">
                        <Image src={o.image} alt="" fill sizes="(min-width:768px) 220px, 46vw" className="object-cover" />
                      </span>
                    ) : (
                      <span className="grid aspect-[4/3] place-items-center bg-primary text-gold">
                        <KindIcon className="h-8 w-8" />
                      </span>
                    )}
                    <span className="block p-3">
                      <span className="line-clamp-2 text-sm font-semibold leading-snug [overflow-wrap:anywhere]">{o.label}</span>
                      {o.sub && <span className="mt-0.5 line-clamp-1 block text-xs text-muted-foreground">{o.sub}</span>}
                      {priceLine(o) && <span className="mt-1 block text-xs font-semibold text-gold-dark">{priceLine(o)}</span>}
                    </span>
                    {on && (
                      <span className="absolute end-2 top-2 grid h-7 w-7 place-items-center rounded-full bg-gold text-ink shadow">
                        <Check className="h-4 w-4" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            {!item && <p className="mt-2 text-xs text-muted-foreground">{t("noItem")}</p>}
          </div>

          {RENTAL_TYPES[kind].length > 0 && (
            <div className="mt-5">
              <p className="mb-2 text-sm font-medium">{t("rentalType")}</p>
              <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={t("rentalType")}>
                {RENTAL_TYPES[kind].map((r) => (
                  <button
                    key={r}
                    type="button"
                    role="radio"
                    aria-checked={rentalType === r}
                    onClick={() => setRentalType(r)}
                    className={cn(
                      "rounded-full border px-4 py-2.5 text-sm font-medium transition active:scale-[0.97] sm:px-5",
                      rentalType === r ? "border-gold bg-gradient-luxury text-ink" : "border-border hover:border-gold/60",
                    )}
                  >
                    {t(`rental.${r}`)}
                  </button>
                ))}
              </div>
            </div>
          )}
        </Card>

        {/* 2. When & where */}
        <Card id="bk-step-2" step={2} title={t("whenTitle")} done={!!form.startDate}>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Label htmlFor="bk-start" required>
                {dateLabel}
              </Label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  id="bk-start"
                  type="date"
                  min={days.today || undefined}
                  className={cn(field, "sm:max-w-xs")}
                  value={form.startDate}
                  onChange={set("startDate")}
                  required
                  aria-invalid={!!dateErr}
                  aria-describedby={dateErr ? "bk-start-err" : undefined}
                />
                <div className="flex gap-2">
                  {(["today", "tomorrow"] as const).map((d) => (
                    <button
                      key={d}
                      type="button"
                      disabled={!days[d]}
                      onClick={() => update("startDate", days[d])}
                      aria-pressed={!!days[d] && form.startDate === days[d]}
                      className={cn(
                        "h-12 flex-1 rounded-xl border px-4 text-sm font-medium transition active:scale-[0.97] sm:flex-none",
                        days[d] && form.startDate === days[d] ? "border-gold bg-gold/10" : "border-input hover:border-gold/60",
                      )}
                    >
                      {t(d)}
                    </button>
                  ))}
                </div>
              </div>
              <FieldError id="bk-start-err" message={dateErr} />
            </div>
            {showEnd && (
              <div>
                <Label htmlFor="bk-end">{t("endDate")}</Label>
                <input id="bk-end" type="date" min={form.startDate || days.today || undefined} className={field} value={form.endDate} onChange={set("endDate")} />
              </div>
            )}
            <div>
              <Label htmlFor="bk-ptime">{t("pickupTime")}</Label>
              <select id="bk-ptime" className={field} value={form.pickupTime} onChange={set("pickupTime")}>
                {TIMES.map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </div>
            {kind === "car" && (
              <div>
                <Label htmlFor="bk-rtime">{t("returnTime")}</Label>
                <select id="bk-rtime" className={field} value={form.returnTime} onChange={set("returnTime")}>
                  {TIMES.map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </div>
            )}
            {kind === "transfer" ? (
              <>
                <div>
                  <Label htmlFor="bk-airport">{t("airport")}</Label>
                  <select id="bk-airport" className={field} value={form.pickupLocation} onChange={set("pickupLocation")}>
                    <option value="">—</option>
                    {props.airports.map((a) => (
                      <option key={a.code} value={`${a.code} – ${a.name}`}>
                        {a.code} – {a.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <Label htmlFor="bk-flight">{t("flightNumber")}</Label>
                  <input id="bk-flight" dir="ltr" className={cn(field, "text-start uppercase")} placeholder="EK 202" value={form.flightNumber} onChange={set("flightNumber")} />
                </div>
                <div className="sm:col-span-2">
                  <Label htmlFor="bk-drop">{t("dropoffLocation")}</Label>
                  <input id="bk-drop" className={field} placeholder={t("pickupPlaceholder")} value={form.dropoffLocation} onChange={set("dropoffLocation")} />
                </div>
              </>
            ) : (
              <>
                <div>
                  <Label htmlFor="bk-pick">{t("pickupLocation")}</Label>
                  <input id="bk-pick" className={field} placeholder={t("pickupPlaceholder")} value={form.pickupLocation} onChange={set("pickupLocation")} />
                </div>
                {kind === "car" && (
                  <div>
                    <Label htmlFor="bk-drop">{t("dropoffLocation")}</Label>
                    <input id="bk-drop" className={field} placeholder={t("dropoffPlaceholder")} value={form.dropoffLocation} onChange={set("dropoffLocation")} />
                  </div>
                )}
              </>
            )}
            {kind !== "car" && (
              <div>
                <Label htmlFor="bk-guests">{t("guests")}</Label>
                <div className="flex h-12 items-center overflow-hidden rounded-xl border border-input bg-background focus-within:border-gold focus-within:ring-2 focus-within:ring-gold/25">
                  <button
                    type="button"
                    aria-label={t("fewer")}
                    onClick={() => update("guests", String(Math.max(1, (Number(form.guests) || 1) - 1)))}
                    className="grid h-full w-12 shrink-0 place-items-center text-muted-foreground transition hover:bg-muted active:scale-95"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <input
                    id="bk-guests"
                    type="number"
                    min={1}
                    max={60}
                    inputMode="numeric"
                    className="h-full w-full min-w-0 bg-transparent text-center text-[0.95rem] font-semibold outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                    value={form.guests}
                    onChange={set("guests")}
                  />
                  <button
                    type="button"
                    aria-label={t("more")}
                    onClick={() => update("guests", String(Math.min(60, (Number(form.guests) || 0) + 1)))}
                    className="grid h-full w-12 shrink-0 place-items-center text-muted-foreground transition hover:bg-muted active:scale-95"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </Card>

        {/* 3. Contact */}
        <Card id="bk-step-3" step={3} title={t("contactTitle")} done={contactDone}>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Label htmlFor="bk-name" required>
                {t("fullName")}
              </Label>
              <input
                id="bk-name"
                className={field}
                autoComplete="name"
                placeholder={t("fullNamePlaceholder")}
                value={form.name}
                onChange={set("name")}
                required
                aria-invalid={!!nameErr}
                aria-describedby={nameErr ? "bk-name-err" : undefined}
              />
              <FieldError id="bk-name-err" message={nameErr} />
            </div>
            <div>
              <Label htmlFor="bk-phone" required>
                {t("phone")}
              </Label>
              <input
                id="bk-phone"
                type="tel"
                dir="ltr"
                inputMode="tel"
                placeholder={t("phonePlaceholder")}
                className={cn(field, "text-start")}
                autoComplete="tel"
                value={form.phone}
                onChange={set("phone")}
                required
                aria-invalid={!!phoneErr}
                aria-describedby={phoneErr ? "bk-phone-err" : undefined}
              />
              <FieldError id="bk-phone-err" message={phoneErr} />
            </div>
            <div>
              <Label htmlFor="bk-email">{t("email")}</Label>
              <input id="bk-email" type="email" dir="ltr" inputMode="email" className={cn(field, "text-start")} autoComplete="email" value={form.email} onChange={set("email")} />
            </div>
          </div>
        </Card>

        {/* 4. Optional extras */}
        <fieldset className="relative min-w-0 overflow-hidden rounded-3xl border border-border bg-card shadow-card">
          <legend className="sr-only">{t("extrasTitle")}</legend>
          <button type="button" aria-expanded={extrasOpen} aria-controls="bk-extras" onClick={() => setExtrasOpen((o) => !o)} className="flex w-full items-center gap-3 p-5 text-start md:px-7">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted text-sm font-bold">4</span>
            <span className="min-w-0 flex-1">
              <span className="block font-display text-lg font-semibold">{t("extrasTitle")}</span>
              <span className="block truncate text-xs text-muted-foreground">
                {t("optional")} · {t(`methods.${form.paymentMethod}`)}
              </span>
            </span>
            <ChevronDown className={cn("h-5 w-5 shrink-0 text-muted-foreground transition-transform", extrasOpen && "rotate-180")} />
          </button>
          <div id="bk-extras" hidden={!extrasOpen} className="border-t border-border p-5 md:p-7">
            <p className="mb-2 text-sm font-medium">{t("payment")}</p>
            <div className="grid gap-2 sm:grid-cols-3" role="radiogroup" aria-label={t("payment")}>
              {(
                [
                  { id: "cash", icon: Banknote },
                  { id: "card", icon: CreditCard },
                  { id: "bank", icon: Building2 },
                ] as const
              ).map(({ id, icon: I }) => (
                <button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={form.paymentMethod === id}
                  onClick={() => setForm((f) => ({ ...f, paymentMethod: id }))}
                  className={cn(
                    "flex items-center gap-3 rounded-2xl border-2 p-3 text-start transition active:scale-[0.98] sm:block sm:p-4",
                    form.paymentMethod === id ? "border-gold bg-gold/10" : "border-border hover:border-gold/50",
                  )}
                >
                  <I className={cn("h-6 w-6 shrink-0", form.paymentMethod === id ? "text-gold-dark" : "text-muted-foreground")} />
                  <span className="block sm:mt-2">
                    <span className="block text-sm font-semibold">{t(`methods.${id}`)}</span>
                    <span className="block text-xs text-muted-foreground">{t(`methods.${id}Text`)}</span>
                  </span>
                </button>
              ))}
            </div>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Label htmlFor="bk-msg">{t("requests")}</Label>
                <textarea id="bk-msg" rows={3} className={cn(field, "h-auto py-3")} placeholder={t("requestsPlaceholder")} value={form.message} onChange={set("message")} />
              </div>
              <div>
                <Label htmlFor="bk-nat">{t("nationality")}</Label>
                <input id="bk-nat" className={field} autoComplete="country-name" value={form.nationality} onChange={set("nationality")} />
              </div>
            </div>
          </div>
          {/* Honeypot, hidden from people and screen readers */}
          <input type="text" name="company" tabIndex={-1} autoComplete="off" value={form.company} onChange={set("company")} className="absolute -left-[9999px] h-0 w-0 opacity-0" aria-hidden />
        </fieldset>
      </div>

      {/* Summary */}
      <aside id="bk-summary" className="lg:sticky lg:top-[calc(var(--header-h)+1.5rem)] lg:self-start">
        <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-elegant">
          <div className="bg-primary p-5 text-white">
            <h2 className="font-display text-xl font-semibold">{t("summary")}</h2>
          </div>
          <div className="p-5">
            {selected ? (
              <>
                {selected.image && (
                  <div className="relative mb-4 aspect-[16/10] overflow-hidden rounded-2xl">
                    <Image src={selected.image} alt={selected.label} fill sizes="360px" className="object-cover" />
                  </div>
                )}
                <p className="font-display text-lg font-semibold">{selected.label}</p>
                {selected.sub && <p className="text-sm text-muted-foreground">{selected.sub}</p>}
                {priceLine(selected) && <p className="mt-1 text-sm font-semibold text-gold-dark">{priceLine(selected)}</p>}
                <dl className="mt-4 space-y-2 border-t border-border pt-4 text-sm">
                  {rentalType && (
                    <div className="flex justify-between gap-3">
                      <dt className="text-muted-foreground">{t("rentalType")}</dt>
                      <dd className="font-medium">{t(`rental.${rentalType}`)}</dd>
                    </div>
                  )}
                  {form.startDate && (
                    <div className="flex justify-between gap-3">
                      <dt className="text-muted-foreground">{dateLabel}</dt>
                      <dd className="font-medium" dir="ltr">
                        {form.startDate}
                        {showEnd && form.endDate ? ` → ${form.endDate}` : ""}
                      </dd>
                    </div>
                  )}
                  {est?.days ? (
                    <div className="flex justify-between gap-3">
                      <dt className="text-muted-foreground">{t("duration")}</dt>
                      <dd className="font-medium">{t("days", { n: est.days })}</dd>
                    </div>
                  ) : null}
                  {est?.hours ? (
                    <div className="flex justify-between gap-3">
                      <dt className="text-muted-foreground">{t("duration")}</dt>
                      <dd className="font-medium">{t("hours", { n: est.hours })}</dd>
                    </div>
                  ) : null}
                </dl>
                {est && (
                  <div className="mt-4 rounded-2xl bg-gold/10 p-4">
                    <p className="text-xs uppercase tracking-wider text-muted-foreground">{t("estimate")}</p>
                    <p className="font-display text-3xl font-bold text-gold-dark">AED {money(est.total)}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{t("estimateNote")}</p>
                  </div>
                )}
              </>
            ) : (
              <p className="py-6 text-center text-sm text-muted-foreground">{t("selectToSee")}</p>
            )}

            {error && (
              <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700" role="alert">
                {error}
              </p>
            )}
            <button type="submit" disabled={sending} className="btn-gold mt-5 w-full py-4 text-base disabled:opacity-60">
              {sending ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" /> {t("sending")}
                </>
              ) : (
                t("confirm")
              )}
            </button>
            <p className="mt-3 text-center text-xs font-medium text-foreground/80">{t("paymentHint")}</p>
            <p className="mt-2 text-center text-xs leading-relaxed text-muted-foreground">{props.terms}</p>
          </div>
        </div>

        <div className="mt-5 rounded-3xl border border-border bg-card p-5">
          <p className="flex items-center gap-2 font-semibold">
            <Shield className="h-5 w-5 text-gold" /> {props.side.secureTitle}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">{props.side.secureText}</p>
          <ul className="mt-3 space-y-1.5 text-sm">
            {props.side.badges.map((b) => (
              <li key={b} className="flex items-center gap-2">
                <Check className="h-4 w-4 text-gold" /> {b}
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-5 rounded-3xl bg-primary p-5 text-white">
          <p className="font-semibold">{props.side.helpTitle}</p>
          <p className="mt-1 text-sm text-white/70">{props.side.helpText}</p>
          <div className="mt-4 grid grid-cols-2 gap-2">
            {props.phone && (
              <a href={`tel:${props.phone}`} className="btn-outline-gold py-2.5 text-sm text-white">
                <Phone className="h-4 w-4" /> {tc("call")}
              </a>
            )}
            {props.whatsapp && (
              <a href={`https://wa.me/${props.whatsapp}`} target="_blank" rel="noopener noreferrer" className="btn-whatsapp py-2.5 text-sm">
                <SocialIcon network="WhatsApp" className="h-4 w-4" /> {tc("whatsapp")}
              </a>
            )}
          </div>
          {props.phone && (
            <p className="mt-3 text-center text-sm text-white/60" dir="ltr">
              {props.phoneLabel}
            </p>
          )}
        </div>
      </aside>

      {/* Phone: the estimate and the send button stay in reach while filling the form. */}
      <div className="fixed inset-x-3 bottom-[calc(0.6rem+env(safe-area-inset-bottom))] z-40 flex h-16 items-center gap-3 rounded-[26px] bg-ink/95 pe-2 ps-5 text-white shadow-float ring-1 ring-white/10 backdrop-blur-xl md:hidden">
        <div className="min-w-0 flex-1 leading-tight">
          {est ? (
            <>
              <p className="text-[11px] text-white/60">{t("estimateShort")}</p>
              <p className="truncate font-display text-lg font-bold text-gold">AED {money(est.total)}</p>
            </>
          ) : (
            <p className="line-clamp-2 text-xs text-white/75">{selected ? selected.label : t("selectToSee")}</p>
          )}
        </div>
        <button type="submit" disabled={sending} className="btn-gold h-12 shrink-0 rounded-full px-5 py-0 text-[0.95rem] disabled:opacity-60">
          {sending ? <Loader2 className="h-5 w-5 animate-spin" /> : t("requestBooking")}
        </button>
      </div>
    </form>
  );
}
