"use client";

import { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import { useTranslations } from "next-intl";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Bottom sheet on phones, centred dialog from `md` up (`side` keeps it a sheet everywhere).
 * Locks page scroll, closes on Escape and backdrop tap, keeps focus inside and returns it
 * to the opener. Rendered in a portal so blurred/sticky parents cannot clip it.
 */
export function Sheet({
  open,
  onClose,
  title,
  children,
  footer,
  className,
  mobileOnly,
}: {
  open: boolean;
  onClose: () => void;
  title: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
  /** Stay a bottom sheet on every screen size (used by the phone menu). */
  mobileOnly?: boolean;
}) {
  const t = useTranslations("nav");
  const id = useId();
  const panel = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeRef.current();
      if (e.key === "Tab" && panel.current) {
        const nodes = panel.current.querySelectorAll<HTMLElement>('a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])');
        if (!nodes.length) return;
        const first = nodes[0];
        const last = nodes[nodes.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    requestAnimationFrame(() => panel.current?.focus());
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
      opener?.focus?.();
    };
  }, [open]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div className={cn("fixed inset-0 z-[70] flex items-end justify-center", !mobileOnly && "md:items-center md:p-6")} role="dialog" aria-modal="true" aria-labelledby={id}>
      <button type="button" tabIndex={-1} aria-hidden className="absolute inset-0 animate-fade-in bg-ink/55 backdrop-blur-[2px]" onClick={onClose} />
      <div
        ref={panel}
        tabIndex={-1}
        className={cn(
          "relative flex max-h-[92dvh] w-full animate-sheet-up flex-col rounded-t-[28px] bg-card text-foreground shadow-elegant outline-none",
          mobileOnly ? "sm:max-w-lg" : "md:max-w-lg md:rounded-[28px]",
          className,
        )}
      >
        <span className={cn("mx-auto mt-2.5 h-1 w-10 rounded-full bg-border", !mobileOnly && "md:hidden")} aria-hidden />
        <div className="flex items-center justify-between gap-4 px-5 pb-2 pt-3 md:pt-5">
          <h2 id={id} className="font-display text-xl font-bold">
            {title}
          </h2>
          <button type="button" onClick={onClose} className="-me-1 inline-flex h-10 w-10 items-center justify-center rounded-full bg-secondary transition hover:bg-border" aria-label={t("close")}>
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto overscroll-contain px-5 pb-5 pt-2">{children}</div>
        {footer && <div className="border-t border-border px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}
