import { cn } from "@/lib/utils";
import { Rich } from "./Rich";

export function SectionHeading({
  eyebrow,
  title,
  text,
  dark,
  align = "center",
  as: Tag = "h2",
  className,
}: {
  eyebrow?: string;
  title: string;
  text?: string;
  dark?: boolean;
  align?: "center" | "start";
  as?: "h1" | "h2";
  className?: string;
}) {
  return (
    <div className={cn("mb-12 md:mb-16", align === "center" ? "mx-auto max-w-3xl text-center" : "max-w-2xl", className)}>
      {eyebrow && <span className={cn(dark ? "eyebrow-dark" : "eyebrow", "mb-5")}>{eyebrow}</span>}
      <Tag className={cn("section-title", dark ? "text-white" : "text-foreground")}>
        <Rich text={title} />
      </Tag>
      {text && (
        <p className={cn("mt-5 text-base leading-relaxed md:text-lg", dark ? "text-white/70" : "text-muted-foreground", align === "center" && "mx-auto max-w-2xl")}>
          {text}
        </p>
      )}
    </div>
  );
}
