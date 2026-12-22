"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { Check, Phone, Share2 } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { SocialIcon } from "./SocialIcon";

/** Floating price + Book bar on phones (replaces the tab bar on detail pages). */
export function StickyBookBar({
  price,
  unit,
  bookHref,
  bookLabel,
  whatsapp,
  call,
}: {
  price?: string | null;
  unit?: string;
  bookHref: string;
  bookLabel: string;
  whatsapp?: string | null;
  call?: string | null;
}) {
  const t = useTranslations("common");
  const both = !!(call && whatsapp);
  const round = both ? "h-11 w-11" : "h-12 w-12";
  return (
    <div className={cn("fixed inset-x-3 bottom-[calc(0.6rem+env(safe-area-inset-bottom))] z-40 flex h-16 items-center rounded-[26px] bg-ink/95 pe-2 text-white shadow-float ring-1 ring-white/10 backdrop-blur-xl md:hidden", both ? "gap-1.5 ps-4" : "gap-2 ps-5")}>
      <div className="min-w-0 flex-1 leading-tight">
        {price ? (
          <>
            <p className="text-[11px] text-white/60">{t("from")}</p>
            <p className="truncate font-display text-base font-bold text-gold min-[375px]:text-lg">
              AED {price}
              {unit && <span className="ms-1 font-sans text-xs font-medium text-white/70 max-[359px]:hidden">{unit}</span>}
            </p>
          </>
        ) : null}
      </div>
      {call && (
        <a href={call} aria-label={t("call")} className={cn("grid shrink-0 place-items-center rounded-full bg-white/10 text-white ring-1 ring-white/15 active:scale-95", round)}>
          <Phone className="h-5 w-5" />
        </a>
      )}
      {whatsapp && (
        <a href={whatsapp} target="_blank" rel="noopener noreferrer" aria-label={t("whatsapp")} className={cn("grid shrink-0 place-items-center rounded-full bg-whatsapp text-white active:scale-95", round)}>
          <SocialIcon network="WhatsApp" className="h-5 w-5" />
        </a>
      )}
      <Link href={bookHref} className={cn("btn-gold h-12 shrink-0 rounded-full py-0 text-[0.95rem]", both ? "px-5" : "px-6")}>
        {both ? t("book") : bookLabel}
      </Link>
    </div>
  );
}

/** Native share sheet on phones; copies the link elsewhere. */
export function ShareButton({ title, className }: { title: string; className?: string }) {
  const t = useTranslations("common");
  const [copied, setCopied] = useState(false);
  async function share() {
    const url = window.location.href.split("#")[0];
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* the visitor closed the share sheet */
    }
  }
  return (
    <button
      type="button"
      onClick={share}
      aria-label={copied ? t("linkCopied") : t("share")}
      className={cn("grid h-11 w-11 place-items-center rounded-full bg-white/95 text-ink shadow-md backdrop-blur transition active:scale-95", className)}
    >
      {copied ? <Check className="h-5 w-5 text-green-600" /> : <Share2 className="h-5 w-5" />}
    </button>
  );
}
