/**
 * Arabic for page-document blocks added after launch. The live database was
 * filled before these existed, so the site falls back to this text until an
 * admin saves an Arabic version under Admin → Page texts. New installs get it
 * from the seed (prisma/seed/content-ar.ts).
 */
export const ADDED_AR: Record<string, Record<string, unknown>> = {
  home: {
    cars: {
      eyebrow: "تأجير السيارات في دبي",
      title: "استأجر *سيارة فاخرة* في دبي",
      text: "سيارات خارقة وسيارات فاخرة وسيارات دفع رباعي عائلية بأسعار يومية واضحة. احجز عبر الإنترنت خلال دقائق أو راسلنا على واتساب.",
      allLabel: "جميع السيارات",
      showMoreLabel: "عرض جميع السيارات",
      viewAllLabel: "عرض كل السيارات",
      compareLabel: "قارن السيارات",
    },
  },
  "car-rental": {
    cars: {
      eyebrow: "جميع السيارات",
      title: "تصفح *سياراتنا*",
      text: "كل السيارات المتاحة للإيجار مع سعرها اليومي. اختر الفئة ورتّب حسب السعر، ثم احجز عبر الإنترنت أو اسألنا على واتساب.",
      allLabel: "جميع السيارات",
      showMoreLabel: "عرض جميع السيارات",
    },
  },
};
