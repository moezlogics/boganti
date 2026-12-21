"use client";

import "./globals.css";

/**
 * Shown only when a page cannot be rendered at all, for example while the database
 * is down and the page has no saved copy (booking, compare, the admin). Pages with a
 * saved copy keep showing it. Uses no database, so the text is here in both languages.
 */
export default function GlobalError() {
  return (
    <html lang="en">
      <head>
        <title>Boganti | Back in a moment</title>
        <meta name="robots" content="noindex" />
      </head>
      <body className="grid min-h-dvh place-items-center bg-background px-6 text-center font-sans text-foreground">
        <main className="max-w-md">
          <h1 className="font-display text-3xl">We&apos;ll be right back</h1>
          <p className="mt-3 text-muted-foreground">This page could not load just now. Please try again in a minute.</p>
          <p lang="ar" dir="rtl" className="mt-6 text-lg font-semibold">
            سنعود خلال لحظات
          </p>
          <p lang="ar" dir="rtl" className="mt-2 text-muted-foreground">
            تعذّر تحميل هذه الصفحة الآن. يرجى المحاولة مرة أخرى بعد دقيقة.
          </p>
          <button type="button" onClick={() => window.location.reload()} className="btn-gold mt-8 h-11 rounded-full px-8">
            Try again · حاول مرة أخرى
          </button>
        </main>
      </body>
    </html>
  );
}
