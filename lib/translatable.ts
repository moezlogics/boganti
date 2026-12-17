/** Fields that have an Arabic version, per table. Shared by site and admin. */
export const TRANSLATABLE = {
  vehicle: ["name", "tagline", "typeLabel", "badge", "description", "highlights", "features", "transmission", "fuelType"],
  category: ["name", "homeDescription", "cardDescription"],
  package: [
    "title",
    "tagline",
    "description",
    "badge",
    "difficulty",
    "duration",
    "timeWindow",
    "groupSize",
    "vehicleLabel",
    "highlights",
    "inclusions",
    "itinerary",
    "priceUnit",
    "priceLabel",
  ],
  transfer: ["name", "vehicles", "description", "features"],
  testimonial: ["location", "body", "vehicleLabel"],
  blog: ["title", "excerpt", "content", "category", "seoTitle", "seoDescription"],
  page: ["title", "content", "seoTitle", "seoDescription"],
  faq: ["question", "answer"],
  meta: ["title", "description", "keywords"],
} as const;

export type TranslatableKind = keyof typeof TRANSLATABLE;
