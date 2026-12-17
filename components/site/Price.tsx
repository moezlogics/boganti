import { money } from "@/lib/utils";
import { cn } from "@/lib/utils";

/** "AED 1,500" with an optional crossed-out old price. */
export function Price({
  value,
  old,
  unit,
  currency = "AED",
  className,
  size = "md",
  dark,
}: {
  value: number | null | undefined;
  old?: number | null;
  unit?: string | null;
  currency?: string;
  className?: string;
  size?: "sm" | "md" | "lg" | "xl";
  dark?: boolean;
}) {
  if (value === null || value === undefined) return null;
  const big = { sm: "text-lg", md: "text-2xl", lg: "text-3xl", xl: "text-4xl md:text-5xl" }[size];
  return (
    <span className={cn("inline-flex flex-wrap items-baseline gap-x-2", className)}>
      {old && old > value ? (
        <span className={cn("text-sm line-through", dark ? "text-white/40" : "text-muted-foreground")}>
          {currency} {money(old)}
        </span>
      ) : null}
      <span className={cn("font-display font-bold text-gold", big)}>
        <span className="text-[0.6em] font-semibold">{currency} </span>
        {money(value)}
      </span>
      {unit ? <span className={cn("text-sm", dark ? "text-white/60" : "text-muted-foreground")}>{unit}</span> : null}
    </span>
  );
}
