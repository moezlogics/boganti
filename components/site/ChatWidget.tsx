"use client";

import { useEffect, useState } from "react";
import { Send, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import type { SiteLogo } from "@/lib/image-info";
import { Logo } from "./Logo";
import { SocialIcon } from "./SocialIcon";
import { usePathname } from "next/navigation";
import { OWN_BOTTOM_BAR } from "./BottomNav";

type Props = {
  whatsapp: string | null;
  logo: SiteLogo;
  title: string;
  status: string;
  greeting: string;
  prompt: string;
  quickReplies: string[];
  inputPlaceholder: string;
  buttonLabel: string;
};

/**
 * Floating WhatsApp helper: quick questions or a typed message open WhatsApp
 * with the text filled in. Nothing is stored on the site.
 */
export function ChatWidget({ whatsapp, logo, title, status, greeting, prompt, quickReplies, inputPlaceholder, buttonLabel }: Props) {
  const nav = useTranslations("nav");
  const common = useTranslations("common");
  const [open, setOpen] = useState(false);
  const ownBar = OWN_BOTTOM_BAR(usePathname());
  const [text, setText] = useState("");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (!whatsapp) return null;
  const digits = whatsapp.replace(/[^0-9]/g, "");
  const send = (msg: string) => {
    const url = `https://wa.me/${digits}${msg.trim() ? `?text=${encodeURIComponent(msg.trim())}` : ""}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  return (
    // Pages with their own bottom bar already offer WhatsApp there on phones.
    <div className={cn("fixed bottom-[calc(env(safe-area-inset-bottom)+5.4rem)] end-4 z-40 md:bottom-6 md:end-6", ownBar && "hidden md:block")}>
      <div
        role="dialog"
        aria-label={title}
        aria-hidden={!open}
        className={cn(
          "absolute bottom-[4.5rem] end-0 w-[min(22rem,calc(100vw-2rem))] origin-bottom-right overflow-hidden rounded-3xl border border-border bg-card shadow-elegant transition-all duration-300 rtl:origin-bottom-left",
          open ? "visible scale-100 opacity-100" : "invisible scale-95 opacity-0",
        )}
      >
        <div className="flex items-center gap-3 bg-primary px-4 py-3.5 text-white">
          <Logo logo={logo} alt="" onDark className="h-10 max-w-[5rem] shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold">{title}</p>
            <p className="flex items-center gap-1.5 text-xs text-white/70">
              <span className="h-2 w-2 rounded-full bg-whatsapp" /> {status}
            </p>
          </div>
          <button type="button" aria-label={nav("close")} onClick={() => setOpen(false)} className="rounded-full p-2 text-white/80 hover:bg-white/10">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="space-y-3 bg-secondary/60 p-4">
          <div className="max-w-[90%] rounded-2xl rounded-ss-sm bg-card p-3 text-sm shadow-sm">
            <p className="font-medium">{greeting}</p>
            <p className="mt-1 text-muted-foreground">{prompt}</p>
          </div>
          <div className="flex flex-col items-end gap-2">
            {quickReplies.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => send(q)}
                className="rounded-2xl rounded-se-sm border border-gold/40 bg-card px-3.5 py-2 text-start text-sm font-medium text-foreground transition hover:bg-gold/15"
              >
                {q}
              </button>
            ))}
          </div>
        </div>
        <form
          className="flex items-center gap-2 border-t border-border p-3"
          onSubmit={(e) => {
            e.preventDefault();
            send(text);
            setText("");
          }}
        >
          <label className="sr-only" htmlFor="chat-input">
            {inputPlaceholder}
          </label>
          <input
            id="chat-input"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={inputPlaceholder}
            className="h-11 min-w-0 flex-1 rounded-xl border border-input bg-background px-3 text-sm outline-none focus:border-gold"
          />
          <button type="submit" aria-label={common("send")} className="flex h-11 w-11 items-center justify-center rounded-xl bg-gold text-ink">
            <Send className="h-4 w-4 rtl:-scale-x-100" />
          </button>
        </form>
        <div className="px-3 pb-3">
          <button type="button" onClick={() => send("")} className="btn-whatsapp w-full">
            <SocialIcon network="WhatsApp" className="h-5 w-5" /> {buttonLabel}
          </button>
        </div>
      </div>

      <button
        type="button"
        aria-label={buttonLabel}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="relative flex h-14 w-14 items-center justify-center rounded-full bg-whatsapp text-white shadow-[0_10px_30px_-8px_rgba(37,211,102,.7)] transition hover:scale-105"
      >
        {!open && <span className="absolute inset-0 animate-ping rounded-full bg-whatsapp/40 [animation-duration:2.5s]" />}
        {open ? <X className="relative h-6 w-6" /> : <SocialIcon network="WhatsApp" className="relative h-7 w-7" />}
      </button>
    </div>
  );
}
