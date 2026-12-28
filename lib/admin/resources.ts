/**
 * The admin's content types. One config drives the list page, the edit form,
 * the API validation and the Arabic tab, so adding a field is a one-line
 * change here (plus the Prisma column). Safe to import in client components.
 */
import { TRANSLATABLE, type TranslatableKind } from "@/lib/translatable";
import { categoryPath } from "@/lib/category-path";
import { PACKAGE_FILTERS, PACKAGE_PLACEMENTS, REVIEW_PLACEMENTS } from "@/lib/placements";

export type FieldType =
  | "text"
  | "textarea"
  | "richtext"
  | "number"
  | "float"
  | "boolean"
  | "image"
  | "images"
  | "video"
  | "strings"
  | "select"
  | "multiselect"
  | "slug"
  | "datetime"
  | "categories";

export type FieldDef = {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  hint?: string;
  options?: readonly { value: string; label: string }[];
  /** Text of the empty choice of a select (default "—"). */
  emptyLabel?: string;
  /** Section heading in the form. */
  section?: string;
  /** Full width in the two-column form grid. */
  wide?: boolean;
  /** Source field for an empty slug. */
  from?: string;
  min?: number;
  max?: number;
};

export type ResourceDef = {
  key: string;
  model: "vehicle" | "vehicleCategory" | "package" | "transferClass" | "testimonial" | "faq" | "blogPost" | "page" | "redirect";
  label: string;
  singular: string;
  description: string;
  kind?: TranslatableKind;
  titleField: string;
  subtitle?: (row: Record<string, unknown>) => string;
  imageField?: string;
  /** Things that keep an item from showing properly on the website; shown in the form and the list. */
  checks?: (row: Record<string, unknown>) => string[];
  /** Path on the website where an item can be seen. */
  publicPath?: (row: Record<string, unknown>) => string | null;
  fields: FieldDef[];
  orderBy: Record<string, "asc" | "desc">[];
  searchFields: string[];
  tags: string[];
  /** Filters shown above the list. */
  filters?: { field: string; label: string; options: readonly { value: string; label: string }[]; array?: boolean }[];
};

/** Per-listing WhatsApp button; empty follows Admin → Site settings › Contact. */
const whatsappField = (what: string): FieldDef => ({
  name: "whatsappButton",
  label: "WhatsApp button",
  type: "select",
  options: [
    { value: "show", label: "Show" },
    { value: "hide", label: "Hide" },
  ],
  emptyLabel: "Site default (Site settings › Contact)",
  hint: `Show or hide the WhatsApp button for this ${what}, whatever the site-wide setting is.`,
});

const aed = (v: unknown) => (typeof v === "number" ? `AED ${v.toLocaleString("en-US")}` : "");

const empty = (v: unknown) => !Array.isArray(v) || v.length === 0;

const placementOptions = PACKAGE_PLACEMENTS.map((p) => ({ value: p.id, label: p.label }));
const reviewOptions = REVIEW_PLACEMENTS.map((p) => ({ value: p.id, label: p.label }));
const filterOptions = PACKAGE_FILTERS.map((f) => ({ value: f, label: f[0].toUpperCase() + f.slice(1) }));
const FAQ_PATHS = ["/", "/car-rental", "/luxury-cars", "/supercars", "/family-cars", "/travel-packages", "/airport-transfers", "/off-road", "/desert-safari", "/booking"].map((p) => ({
  value: p,
  label: p === "/" ? "Home" : p,
}));

export const RESOURCES: ResourceDef[] = [
  {
    key: "vehicles",
    model: "vehicle",
    label: "Vehicles",
    singular: "vehicle",
    description: "Cars and desert buggies. Buggies are the vehicles with 30/60-minute prices; they show on the Desert Safari page.",
    kind: "vehicle",
    titleField: "name",
    subtitle: (r) => [r.typeLabel, r.pricePerDay ? `${aed(r.pricePerDay)}/day` : r.price30Min ? `${aed(r.price30Min)} / 30 min` : ""].filter(Boolean).join(" · "),
    imageField: "images",
    publicPath: (r) => `/vehicle/${r.slug}`,
    checks: (r) => [
      ...(empty(r.categories) && !r.price30Min && !r.price60Min ? ["No category is ticked, so this car is missing from the car lists."] : []),
      ...(empty(r.images) ? ["It has no photo yet."] : []),
      ...(!r.pricePerDay && !r.pricePerHour && !r.price30Min && !r.price60Min ? ["It has no price yet."] : []),
    ],
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    searchFields: ["name", "brand", "slug"],
    tags: ["vehicles", "categories"],
    filters: [],
    fields: [
      { name: "name", label: "Name", type: "text", required: true, section: "Basics" },
      { name: "slug", label: "URL slug", type: "slug", from: "name", hint: "Used in /vehicle/… — leave empty to create it from the name." },
      { name: "brand", label: "Brand", type: "text" },
      { name: "typeLabel", label: "Type label", type: "text", hint: "e.g. Convertible, Luxury SUV, Desert Buggy" },
      { name: "tagline", label: "Tagline", type: "text", wide: true },
      { name: "badge", label: "Badge", type: "text", hint: "Small label on the photo, e.g. Most Popular" },
      { name: "categories", label: "Categories", type: "categories", hint: "Which category pages show this vehicle." },
      { name: "description", label: "Description", type: "textarea", wide: true },
      { name: "images", label: "Photos", type: "images", wide: true, hint: "Choose as many photos as you like at once. The first one is the main photo; drag a photo or use its buttons to change the order." },
      { name: "video", label: "Video (optional)", type: "video", wide: true },
      { name: "pricePerDay", label: "Price per day (AED)", type: "number", section: "Prices" },
      { name: "pricePerHour", label: "Price per hour (AED)", type: "number" },
      { name: "price30Min", label: "Buggy: price 30 minutes (AED)", type: "number" },
      { name: "price60Min", label: "Buggy: price 60 minutes (AED)", type: "number" },
      { name: "horsepower", label: "Horsepower", type: "number", section: "Specifications" },
      { name: "topSpeed", label: "Top speed", type: "text", hint: "e.g. 325 km/h" },
      { name: "acceleration", label: "0–100 km/h", type: "text", hint: "e.g. 3.1s" },
      { name: "engine", label: "Engine", type: "text" },
      { name: "transmission", label: "Transmission", type: "text" },
      { name: "fuelType", label: "Fuel type", type: "text" },
      { name: "seats", label: "Seats", type: "number" },
      { name: "bags", label: "Bags", type: "number" },
      { name: "year", label: "Model year", type: "number" },
      { name: "highlights", label: "Highlights", type: "strings", wide: true, section: "Features" },
      { name: "features", label: "Features", type: "strings", wide: true },
      { name: "isPublished", label: "Show on website", type: "boolean", section: "Visibility" },
      { name: "available", label: "Available now", type: "boolean" },
      { name: "featured", label: "Featured", type: "boolean" },
      { name: "showOnHome", label: "Show in the home page off-road fleet", type: "boolean", hint: "Cars always show in the home page car list; this adds a vehicle to the off-road fleet section further down." },
      whatsappField("vehicle"),
      { name: "sortOrder", label: "Sort order", type: "number", hint: "Lower numbers come first." },
      { name: "seoTitle", label: "SEO title", type: "text", section: "Search engines", wide: true },
      { name: "seoDescription", label: "SEO description", type: "textarea", wide: true },
    ],
  },
  {
    key: "categories",
    model: "vehicleCategory",
    label: "Car categories",
    singular: "category",
    description: "Luxury Cars, Supercars, Family Cars and Large Vehicles: the cards on the home page and the Car Rental page.",
    kind: "category",
    titleField: "name",
    subtitle: (r) => [r.vehicleCount ? `${r.vehicleCount} vehicles` : "", r.fromPrice ? `from ${aed(r.fromPrice)}/day` : ""].filter(Boolean).join(" · "),
    imageField: "image",
    publicPath: (r) => (r.listed ? categoryPath(String(r.slug)) : null),
    orderBy: [{ sortOrder: "asc" }],
    searchFields: ["name", "slug"],
    tags: ["categories"],
    fields: [
      { name: "name", label: "Name", type: "text", required: true },
      { name: "slug", label: "URL slug", type: "slug", from: "name", hint: "Luxury Cars, Supercars, Family Cars, Large Vehicles and Off-road have their own page, so their address cannot change. A new category opens as a tab of the Car Rental page." },
      { name: "homeDescription", label: "Text on the home page card", type: "textarea", wide: true },
      { name: "cardDescription", label: "Text on the Car Rental page card", type: "textarea", wide: true },
      { name: "image", label: "Card photo", type: "image", wide: true },
      { name: "brands", label: "Brand chips", type: "strings", wide: true },
      { name: "vehicleCount", label: "Vehicle count shown", type: "text", hint: "e.g. 45" },
      { name: "fromPrice", label: "From price per day (AED)", type: "number" },
      { name: "heroVehicleSlug", label: "Slideshow vehicle (slug)", type: "text", hint: "Featured card only: its photos play in the slideshow." },
      { name: "featured", label: "Featured (large card)", type: "boolean" },
      { name: "listed", label: "Show as a category card", type: "boolean" },
      { name: "isPublished", label: "Published", type: "boolean" },
      { name: "sortOrder", label: "Sort order", type: "number" },
    ],
  },
  {
    key: "packages",
    model: "package",
    label: "Tours & packages",
    singular: "package",
    description: "Desert safaris, tours, rental plans and VIP experiences. Pick the page sections each one appears in.",
    kind: "package",
    titleField: "title",
    subtitle: (r) => [aed(r.price), Array.isArray(r.placements) ? `${r.placements.length} section(s)` : ""].filter(Boolean).join(" · "),
    imageField: "image",
    checks: (r) => (empty(r.placements) ? ["Nothing is ticked under “Show in”, so it does not show on any page."] : []),
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    searchFields: ["title", "slug"],
    tags: ["packages"],
    filters: [{ field: "placements", label: "Section", options: placementOptions, array: true }],
    fields: [
      { name: "title", label: "Title", type: "text", required: true, section: "Basics" },
      { name: "slug", label: "Slug", type: "slug", from: "title" },
      { name: "tagline", label: "Subtitle", type: "text", wide: true },
      { name: "description", label: "Description", type: "textarea", wide: true },
      { name: "image", label: "Photo", type: "image", wide: true },
      { name: "placements", label: "Show in", type: "multiselect", options: placementOptions, wide: true },
      { name: "badge", label: "Badge", type: "text", hint: "e.g. Best Seller, Most Popular" },
      { name: "filterTag", label: "Filter tab (Travel Packages page)", type: "select", options: filterOptions },
      { name: "price", label: "Price (AED)", type: "number", section: "Price" },
      { name: "oldPrice", label: "Old price (AED, crossed out)", type: "number" },
      { name: "priceUnit", label: "Price unit", type: "text", hint: "e.g. / person — leave empty for a total price" },
      { name: "priceLabel", label: "Price text instead of the number", type: "text", hint: "e.g. From AED 299/day" },
      { name: "duration", label: "Duration", type: "text", section: "Details" },
      { name: "timeWindow", label: "Time", type: "text", hint: "e.g. 3:00 PM – 9:30 PM" },
      { name: "groupSize", label: "Group size", type: "text" },
      { name: "vehicleLabel", label: "Vehicle", type: "text" },
      { name: "difficulty", label: "Difficulty", type: "text" },
      { name: "rating", label: "Rating (0–5)", type: "float", max: 5 },
      { name: "reviewCount", label: "Number of reviews", type: "number" },
      { name: "highlights", label: "Highlights", type: "strings", wide: true },
      { name: "inclusions", label: "What's included", type: "strings", wide: true },
      { name: "itinerary", label: "Itinerary stops", type: "strings", wide: true },
      { name: "featured", label: "Featured", type: "boolean", section: "Visibility" },
      { name: "isPublished", label: "Published", type: "boolean" },
      whatsappField("tour or package"),
      { name: "sortOrder", label: "Sort order", type: "number" },
    ],
  },
  {
    key: "transfers",
    model: "transferClass",
    label: "Airport transfer classes",
    singular: "transfer class",
    description: "Business, First Class, Royal VIP and Family & Group, with their prices.",
    kind: "transfer",
    titleField: "name",
    subtitle: (r) => [r.vehicles, aed(r.price)].filter(Boolean).join(" · "),
    orderBy: [{ sortOrder: "asc" }],
    searchFields: ["name", "slug"],
    tags: ["transfers"],
    fields: [
      { name: "name", label: "Name", type: "text", required: true },
      { name: "slug", label: "Slug", type: "slug", from: "name" },
      { name: "icon", label: "Icon (emoji)", type: "text" },
      { name: "vehicles", label: "Vehicles", type: "text", required: true, hint: "e.g. Mercedes E-Class or similar" },
      { name: "description", label: "Description", type: "textarea", wide: true },
      { name: "price", label: "Price (AED)", type: "number", required: true },
      { name: "passengers", label: "Passengers", type: "number" },
      { name: "luggage", label: "Bags", type: "number" },
      { name: "features", label: "Features", type: "strings", wide: true },
      { name: "featured", label: "Most popular", type: "boolean" },
      { name: "isPublished", label: "Published", type: "boolean" },
      { name: "sortOrder", label: "Sort order", type: "number" },
    ],
  },
  {
    key: "reviews",
    model: "testimonial",
    label: "Customer reviews",
    singular: "review",
    description: "Reviews shown on the Luxury Cars and Desert Safari pages. Only publish reviews from real customers.",
    kind: "testimonial",
    titleField: "authorName",
    subtitle: (r) => [r.location, `${r.rating}★`].filter(Boolean).join(" · "),
    imageField: "avatar",
    checks: (r) => (empty(r.placements) ? ["No page is ticked under “Show on”, so it does not show anywhere."] : []),
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    searchFields: ["authorName", "body"],
    tags: ["testimonials"],
    filters: [{ field: "placements", label: "Page", options: reviewOptions, array: true }],
    fields: [
      { name: "authorName", label: "Name", type: "text", required: true },
      { name: "location", label: "Country / city", type: "text" },
      { name: "body", label: "Review", type: "textarea", required: true, wide: true },
      { name: "rating", label: "Stars (1–5)", type: "number", min: 1, max: 5 },
      { name: "vehicleLabel", label: "Car or tour", type: "text" },
      { name: "avatar", label: "Photo (optional)", type: "image", wide: true },
      { name: "placements", label: "Show on", type: "multiselect", options: reviewOptions, wide: true },
      { name: "isPublished", label: "Published", type: "boolean" },
      { name: "sortOrder", label: "Sort order", type: "number" },
    ],
  },
  {
    key: "faqs",
    model: "faq",
    label: "FAQ",
    singular: "question",
    description: "Questions and answers. Pick the pages they appear on; Google can show them in search results.",
    kind: "faq",
    titleField: "question",
    subtitle: (r) => (Array.isArray(r.placements) ? r.placements.join(", ") : ""),
    checks: (r) => (empty(r.placements) ? ["No page is ticked under “Show on”, so it does not show anywhere."] : []),
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    searchFields: ["question", "answer"],
    tags: ["faqs"],
    fields: [
      { name: "question", label: "Question", type: "text", required: true, wide: true },
      { name: "answer", label: "Answer", type: "textarea", required: true, wide: true },
      { name: "placements", label: "Show on", type: "multiselect", options: FAQ_PATHS, wide: true },
      { name: "isPublished", label: "Published", type: "boolean" },
      { name: "sortOrder", label: "Sort order", type: "number" },
    ],
  },
  {
    key: "blog",
    model: "blogPost",
    label: "Blog",
    singular: "article",
    description: "Articles on /blog. Featured articles come first.",
    kind: "blog",
    titleField: "title",
    subtitle: (r) => [r.category, r.publishedAt ? new Date(String(r.publishedAt)).toLocaleDateString("en-GB") : ""].filter(Boolean).join(" · "),
    imageField: "coverImage",
    publicPath: (r) => `/blog/${r.slug}`,
    orderBy: [{ publishedAt: "desc" }],
    searchFields: ["title", "slug", "category"],
    tags: ["blog"],
    fields: [
      { name: "title", label: "Title", type: "text", required: true, wide: true },
      { name: "slug", label: "URL slug", type: "slug", from: "title" },
      { name: "category", label: "Category", type: "text", required: true },
      { name: "excerpt", label: "Summary", type: "textarea", required: true, wide: true },
      { name: "coverImage", label: "Cover photo", type: "image", wide: true },
      { name: "content", label: "Article", type: "richtext", required: true, wide: true },
      { name: "author", label: "Author", type: "text", required: true },
      { name: "readMinutes", label: "Minutes to read", type: "number" },
      { name: "publishedAt", label: "Publish date", type: "datetime", hint: "A future date schedules the article." },
      { name: "featured", label: "Featured", type: "boolean" },
      { name: "isPublished", label: "Published", type: "boolean" },
      { name: "seoTitle", label: "SEO title", type: "text", section: "Search engines", wide: true },
      { name: "seoDescription", label: "SEO description", type: "textarea", wide: true },
    ],
  },
  {
    key: "pages",
    model: "page",
    label: "Pages",
    singular: "page",
    description: "Simple pages such as Terms & Conditions and Privacy Policy, linked in the footer.",
    kind: "page",
    titleField: "title",
    subtitle: (r) => `/${r.slug}`,
    publicPath: (r) => `/${r.slug}`,
    orderBy: [{ title: "asc" }],
    searchFields: ["title", "slug"],
    tags: ["pages"],
    fields: [
      { name: "title", label: "Title", type: "text", required: true },
      { name: "slug", label: "URL slug", type: "slug", from: "title" },
      { name: "content", label: "Content", type: "richtext", required: true, wide: true },
      { name: "showInFooter", label: "Link in the footer", type: "boolean" },
      { name: "isPublished", label: "Published", type: "boolean" },
      { name: "seoTitle", label: "SEO title", type: "text", section: "Search engines", wide: true },
      { name: "seoDescription", label: "SEO description", type: "textarea", wide: true },
    ],
  },
  {
    key: "redirects",
    model: "redirect",
    label: "Redirects",
    singular: "redirect",
    description: "Send old links to new pages. When you change the address of a vehicle, article or page, its redirect is added here by itself. A new redirect works within a minute.",
    titleField: "source",
    subtitle: (r) => `to ${r.destination} · ${r.permanent ? "301" : "302"} · ${r.hits ?? 0} hits`,
    orderBy: [{ createdAt: "desc" }],
    searchFields: ["source", "destination"],
    tags: ["redirects"],
    fields: [
      { name: "source", label: "Old path", type: "text", required: true, hint: "Starts with /, e.g. /old-page", wide: true },
      { name: "destination", label: "New path or URL", type: "text", required: true, hint: "e.g. /luxury-cars", wide: true },
      { name: "permanent", label: "Permanent (301)", type: "boolean" },
      { name: "isActive", label: "Active", type: "boolean" },
      { name: "note", label: "Note", type: "text", wide: true },
    ],
  },
];

export function getResource(key: string): ResourceDef | undefined {
  return RESOURCES.find((r) => r.key === key);
}

/** Fields with an Arabic version for this resource. */
export function translatableFields(def: ResourceDef): FieldDef[] {
  if (!def.kind) return [];
  const names = TRANSLATABLE[def.kind] as readonly string[];
  return def.fields.filter((f) => names.includes(f.name));
}

/** Empty values for a new item. */
export function blankItem(def: ResourceDef): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const f of def.fields) {
    if (f.type === "boolean") out[f.name] = ["isPublished", "available", "listed", "isActive", "permanent", "showInFooter"].includes(f.name);
    else if (["images", "strings", "multiselect", "categories"].includes(f.type)) out[f.name] = [];
    else if (f.type === "number" || f.type === "float") out[f.name] = f.name === "sortOrder" ? 0 : f.name === "rating" ? 5 : null;
    else if (f.type === "datetime") out[f.name] = new Date().toISOString();
    else out[f.name] = "";
  }
  if (def.key === "transfers") out.icon = "🚗";
  if (def.key === "blog") out.readMinutes = 5;
  return out;
}
