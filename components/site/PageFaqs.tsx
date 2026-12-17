import { Plus } from "lucide-react";
import { getTranslations } from "next-intl/server";
import type { Locale } from "@/lib/i18n-content";
import { getFaqs } from "@/lib/queries/catalog";
import { faqSchema } from "@/lib/schema";
import { JsonLd } from "@/components/site/JsonLd";
import { SectionHeading } from "@/components/site/SectionHeading";

/**
 * Questions added under Admin → FAQs with this page ticked in "Show on".
 * Renders nothing until at least one is published, so no page shows an empty block.
 * Native <details>: works without JavaScript and the answers stay crawlable.
 */
export async function PageFaqs({ path, locale }: { path: string; locale: Locale }) {
  const [faqs, t] = await Promise.all([getFaqs(locale, path), getTranslations("common")]);
  if (!faqs.length) return null;
  return (
    <section className="section bg-background" aria-label={t("faqTitle")}>
      <div className="container max-w-3xl">
        <SectionHeading eyebrow={t("faqEyebrow")} title={t("faqTitle")} className="mb-8 md:mb-12" />
        <div className="divide-y divide-border rounded-2xl border border-border bg-card px-5 shadow-sm md:px-7">
          {faqs.map((f) => (
            <details key={f.id} className="group">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-start text-[15px] font-semibold text-foreground md:py-5 md:text-base [&::-webkit-details-marker]:hidden">
                {f.question}
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-secondary text-foreground transition-colors group-open:bg-gold group-open:text-primary">
                  <Plus className="h-4 w-4 transition-transform duration-200 group-open:rotate-45" aria-hidden />
                </span>
              </summary>
              <p className="whitespace-pre-line pb-5 text-[15px] leading-7 text-muted-foreground">{f.answer}</p>
            </details>
          ))}
        </div>
      </div>
      <JsonLd data={faqSchema(faqs)} />
    </section>
  );
}
