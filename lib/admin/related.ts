/** Other admin sections that feed each page, shown next to that page's text editor. */
const pkg = (placement: string) => `/admin/packages?placements=${placement}`;
const reviews = (placement: string) => `/admin/reviews?placements=${placement}`;

export type RelatedLink = { label: string; href: string; hint?: string };

export const RELATED_ADMIN: Record<string, RelatedLink[]> = {
  global: [
    { label: "Phone, WhatsApp, logo & colours", href: "/admin/settings" },
    { label: "Footer pages (Terms, Privacy)", href: "/admin/pages" },
  ],
  home: [
    { label: "Car categories", href: "/admin/categories", hint: "The category cards" },
    { label: "Home → Travel Packages", href: pkg("home-packages") },
    { label: "Home → Off-Road Experiences", href: pkg("home-offroad") },
    { label: "Airport transfer classes", href: "/admin/transfers" },
    { label: "Vehicles", href: "/admin/vehicles", hint: "Switch on “Show on home” for the fleet section" },
    { label: "Blog articles", href: "/admin/blog" },
  ],
  "car-rental": [
    { label: "Pricing plans", href: pkg("rental-plans"), hint: "Daily, Weekly and Monthly cards" },
    { label: "Car categories", href: "/admin/categories" },
    { label: "Questions & answers", href: "/admin/faqs" },
  ],
  "luxury-cars": [
    { label: "Vehicles", href: "/admin/vehicles" },
    { label: "Premium packages", href: pkg("luxury-packages") },
    { label: "Reviews on this page", href: reviews("luxury-cars") },
  ],
  supercars: [
    { label: "Vehicles", href: "/admin/vehicles" },
    { label: "Exclusive experiences", href: pkg("supercar-experiences") },
  ],
  "family-cars": [
    { label: "Vehicles", href: "/admin/vehicles" },
    { label: "Curated experiences", href: pkg("family-packages") },
  ],
  "large-vehicles": [
    { label: "Vehicles", href: "/admin/vehicles", hint: "Add vehicles to the Large Vehicles category to replace “Coming Soon”" },
    { label: "Car categories", href: "/admin/categories" },
  ],
  "travel-packages": [{ label: "Travel packages", href: pkg("travel-packages") }],
  "airport-transfers": [{ label: "Transfer classes & prices", href: "/admin/transfers" }],
  "off-road": [
    { label: "Off-road tours", href: pkg("offroad-tours") },
    { label: "Buggies", href: "/admin/vehicles" },
  ],
  "desert-safari": [
    { label: "Buggies & their prices", href: "/admin/vehicles" },
    { label: "Reviews on this page", href: reviews("desert-safari") },
  ],
  booking: [
    { label: "Booking requests", href: "/admin/leads" },
    { label: "Transfer classes", href: "/admin/transfers" },
  ],
  blog: [{ label: "Blog articles", href: "/admin/blog" }],
};
