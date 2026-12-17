"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Mail } from "lucide-react";

export function Newsletter({ title, text, placeholder, button }: { title: string; text: string; placeholder: string; button: string }) {
  const t = useTranslations("common");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      toast.error(t("invalidEmail"));
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), locale: document.documentElement.lang }),
      });
      if (!res.ok) throw new Error();
      setDone(true);
      setEmail("");
      toast.success(t("subscribed"));
    } catch {
      toast.error(t("error"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="relative overflow-hidden rounded-3xl bg-primary p-8 text-white md:p-12">
      <div className="pointer-events-none absolute -end-20 -top-20 h-64 w-64 rounded-full bg-gold/20 blur-3xl" />
      <div className="relative grid items-center gap-6 md:grid-cols-2 md:gap-10">
        <div>
          <h3 className="font-display text-2xl font-bold md:text-3xl">{title}</h3>
          <p className="mt-2 text-white/70">{text}</p>
        </div>
        {done ? (
          <p className="rounded-2xl border border-gold/30 bg-gold/10 p-4 text-center font-medium text-gold-light">{t("subscribed")}</p>
        ) : (
          <form onSubmit={submit} className="flex flex-col gap-3 sm:flex-row">
            <label htmlFor="newsletter-email" className="sr-only">
              {placeholder}
            </label>
            <div className="relative flex-1">
              <Mail className="pointer-events-none absolute start-4 top-1/2 h-4 w-4 -translate-y-1/2 text-white/50" />
              <input
                id="newsletter-email"
                type="email"
                inputMode="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={placeholder}
                className="h-12 w-full rounded-xl border border-white/15 bg-white/10 ps-11 pe-4 text-white placeholder:text-white/50 focus:border-gold focus:outline-none"
                required
              />
            </div>
            <button type="submit" disabled={busy} className="btn-gold h-12 px-7">
              {button}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
