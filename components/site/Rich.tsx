import { Fragment } from "react";
import { cn } from "@/lib/utils";

/**
 * Renders text where *words* are highlighted (gold by default). Used for
 * headings like "Car Rental *Categories*" coming from page content.
 */
export function Rich({ text, className, accent = "text-gold" }: { text: string | null | undefined; className?: string; accent?: string }) {
  if (!text) return null;
  const parts = text.split(/(\*[^*]+\*)/g).filter(Boolean);
  return (
    <span className={className}>
      {parts.map((p, i) =>
        p.startsWith("*") && p.endsWith("*") ? (
          <span key={i} className={cn(accent)}>
            {p.slice(1, -1)}
          </span>
        ) : (
          <Fragment key={i}>{p}</Fragment>
        ),
      )}
    </span>
  );
}

/** Plain text without the *highlight* markers (for alt text, meta, JSON-LD). */
export function plain(text: string | null | undefined): string {
  return (text || "").replace(/\*/g, "");
}
