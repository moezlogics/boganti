/** Page sections that list packages. A package can be placed in several. */
export const PACKAGE_PLACEMENTS = [
  { id: "home-packages", label: "Home → Travel Packages" },
  { id: "home-offroad", label: "Home → Off-Road Experiences" },
  { id: "travel-packages", label: "Travel Packages page" },
  { id: "offroad-tours", label: "Off-Road page → Choose Your Adventure" },
  { id: "rental-plans", label: "Car Rental page → Rental Packages" },
  { id: "luxury-packages", label: "Luxury Cars page → Premium Packages" },
  { id: "supercar-experiences", label: "Supercars page → Exclusive Experiences" },
  { id: "family-packages", label: "Family Cars page → Curated Experiences" },
] as const;

export type PackagePlacement = (typeof PACKAGE_PLACEMENTS)[number]["id"];

/** Pages that show customer reviews. */
export const REVIEW_PLACEMENTS = [
  { id: "luxury-cars", label: "Luxury Cars page" },
  { id: "desert-safari", label: "Desert Safari page" },
  { id: "home", label: "Home page" },
] as const;

/** Package filter tabs on /travel-packages. */
export const PACKAGE_FILTERS = ["morning", "evening", "overnight", "adventure", "vip", "family"] as const;

export const LEAD_TYPES = ["CAR", "BUGGY", "PACKAGE", "TRANSFER", "CUSTOM", "CONTACT"] as const;
export const LEAD_STATUSES = ["NEW", "CONTACTED", "CONFIRMED", "COMPLETED", "CANCELLED", "SPAM"] as const;
