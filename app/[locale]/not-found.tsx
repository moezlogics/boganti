import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Compass } from "lucide-react";

// Next adds noindex to 404 responses itself.
export const metadata = { title: "Page not found | Boganti Dubai" };

export default async function NotFound() {
  const t = await getTranslations("notFound");
  const nav = await getTranslations("nav");
  return (
    <section className="flex min-h-[70vh] items-center bg-secondary/50 py-20">
      <div className="container max-w-xl text-center">
        <Compass className="mx-auto h-14 w-14 text-gold" />
        <p className="mt-6 font-display text-7xl font-bold text-gold">404</p>
        <h1 className="mt-2 font-display text-3xl font-bold">{t("title")}</h1>
        <p className="mt-3 text-muted-foreground">{t("text")}</p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Link href="/" className="btn-gold px-7 py-3">
            {t("home")}
          </Link>
          <Link href="/car-rental" className="btn-outline-gold px-7 py-3">
            {nav("carRental")}
          </Link>
        </div>
      </div>
    </section>
  );
}
