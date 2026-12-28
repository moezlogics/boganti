/** Categories with their own page on the website. */
export const OWN_PAGE_CATEGORIES = ["luxury-cars", "supercars", "family-cars", "large-vehicles", "off-road"];

/** Where a category card leads. A category added in the admin has no page of its own, so it opens the car list with its tab chosen. */
export function categoryPath(slug: string) {
  return OWN_PAGE_CATEGORIES.includes(slug) ? `/${slug}` : `/car-rental?category=${encodeURIComponent(slug)}#all-cars`;
}
