import "server-only";
import type { BlogPost, Package, TransferClass, Vehicle } from "@prisma/client";
import type { SiteSettings } from "@/lib/settings";
import { absoluteUrl, mediaUrl, SITE_URL } from "@/lib/url";
import { digitsOnly } from "@/lib/whatsapp";
import type { Locale } from "@/lib/i18n-content";
import { plainText } from "@/lib/seo";

export const ORG_ID = `${SITE_URL}/#organization`;
export const WEBSITE_ID = `${SITE_URL}/#website`;

/** The business: a car rental company that also runs tours and transfers. */
export function businessSchema(settings: SiteSettings, locale: Locale) {
  const address = locale === "ar" ? settings.ADDRESS_AR || settings.ADDRESS : settings.ADDRESS;
  const data: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": ["AutoRental", "TravelAgency"],
    "@id": ORG_ID,
    name: settings.SITE_NAME,
    legalName: settings.LEGAL_NAME,
    url: SITE_URL,
    logo: absoluteUrl(mediaUrl(settings.SITE_LOGO)),
    image: absoluteUrl(mediaUrl(settings.DEFAULT_OG_IMAGE)),
    areaServed: [{ "@type": "City", name: "Dubai" }, { "@type": "Country", name: "United Arab Emirates" }],
    currenciesAccepted: "AED",
    paymentAccepted: "Cash, Credit Card, Bank Transfer",
    knowsLanguage: ["en", "ar"],
  };
  if (settings.PHONE) data.telephone = `+${digitsOnly(settings.PHONE)}`;
  if (settings.EMAIL) data.email = settings.EMAIL;
  if (settings.PRICE_RANGE) data.priceRange = settings.PRICE_RANGE;
  if (address) {
    data.address = { "@type": "PostalAddress", streetAddress: address.replace(/\n/g, ", "), addressLocality: "Dubai", addressCountry: "AE" };
  }
  const lat = parseFloat(settings.GEO_LAT);
  const lng = parseFloat(settings.GEO_LNG);
  if (Number.isFinite(lat) && Number.isFinite(lng)) data.geo = { "@type": "GeoCoordinates", latitude: lat, longitude: lng };
  if (settings.MAP_URL) data.hasMap = settings.MAP_URL;
  if (settings.open247) {
    data.openingHoursSpecification = {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
      opens: "00:00",
      closes: "23:59",
    };
  }
  const sameAs = [...settings.socialLinks.map((s) => s.url), settings.MAP_URL].filter(Boolean);
  if (sameAs.length) data.sameAs = sameAs;
  if (settings.WHATSAPP || settings.PHONE) {
    data.contactPoint = {
      "@type": "ContactPoint",
      telephone: `+${digitsOnly(settings.WHATSAPP || settings.PHONE)}`,
      contactType: "reservations",
      availableLanguage: ["English", "Arabic"],
      hoursAvailable: "Mo-Su 00:00-23:59",
    };
  }
  return data;
}

export function websiteSchema(settings: SiteSettings, locale: Locale) {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    name: settings.SITE_NAME,
    url: SITE_URL,
    inLanguage: locale === "ar" ? "ar-AE" : "en-AE",
    publisher: { "@id": ORG_ID },
  };
}

export function breadcrumbSchema(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: absoluteUrl(it.path) })),
  };
}

function offer(price: number | null | undefined, unit: "DAY" | "HUR" | "MIN" | null, url: string, minutes?: number) {
  if (!price) return null;
  const spec: Record<string, unknown> = { "@type": "UnitPriceSpecification", price, priceCurrency: "AED" };
  if (unit) {
    spec.unitCode = unit;
    if (minutes) spec.referenceQuantity = { "@type": "QuantitativeValue", value: minutes, unitCode: "MIN" };
  }
  return {
    "@type": "Offer",
    price,
    priceCurrency: "AED",
    availability: "https://schema.org/InStock",
    url,
    seller: { "@id": ORG_ID },
    priceSpecification: spec,
  };
}

/** A rentable vehicle, with its rental prices as offers. */
export function vehicleSchema(v: Vehicle) {
  const url = absoluteUrl(`/vehicle/${v.slug}`);
  const offers = [
    offer(v.pricePerDay, "DAY", url),
    offer(v.pricePerHour, "HUR", url),
    offer(v.price30Min, "MIN", url, 30),
    offer(v.price60Min, "MIN", url, 60),
  ].filter(Boolean);
  const data: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": ["Product", "Car"],
    "@id": `${url}#vehicle`,
    name: v.name,
    url,
    description: plainText(v.description, 300) || undefined,
    image: v.images.map((i) => absoluteUrl(mediaUrl(i))),
    category: v.typeLabel || undefined,
  };
  if (v.brand) data.brand = { "@type": "Brand", name: v.brand };
  if (v.seats) data.seatingCapacity = v.seats;
  if (v.year) data.vehicleModelDate = String(v.year);
  if (v.transmission) data.vehicleTransmission = v.transmission;
  if (v.fuelType) data.fuelType = v.fuelType;
  if (v.horsepower) data.vehicleEngine = { "@type": "EngineSpecification", enginePower: { "@type": "QuantitativeValue", value: v.horsepower, unitCode: "BHP" }, name: v.engine || undefined };
  if (offers.length) data.offers = offers.length === 1 ? offers[0] : offers;
  return data;
}

/** A tour or experience. */
export function packageSchema(p: Package, pagePath: string) {
  const url = absoluteUrl(`${pagePath}#${p.slug}`);
  const data: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "TouristTrip",
    name: p.title,
    description: plainText(p.description || p.tagline, 300) || undefined,
    image: p.image ? absoluteUrl(mediaUrl(p.image)) : undefined,
    touristType: p.groupSize || undefined,
    provider: { "@id": ORG_ID },
    url,
  };
  if (p.itinerary.length) {
    data.itinerary = { "@type": "ItemList", itemListElement: p.itinerary.map((name, i) => ({ "@type": "ListItem", position: i + 1, name })) };
  }
  if (p.price) {
    data.offers = { "@type": "Offer", price: p.price, priceCurrency: "AED", availability: "https://schema.org/InStock", url, seller: { "@id": ORG_ID } };
  }
  if (p.rating && p.reviewCount) {
    data.aggregateRating = { "@type": "AggregateRating", ratingValue: p.rating, reviewCount: p.reviewCount, bestRating: 5 };
  }
  return data;
}

/** Airport transfer service with each class as an offer. */
export function transferSchema(classes: TransferClass[], airports: { code: string; name: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    serviceType: "Airport transfer",
    name: "Luxury Airport Transfers in Dubai",
    provider: { "@id": ORG_ID },
    areaServed: airports.map((a) => ({ "@type": "Airport", name: a.name, iataCode: a.code })),
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: "Transfer classes",
      itemListElement: classes.map((c) => ({
        "@type": "Offer",
        name: c.name,
        description: c.vehicles,
        price: c.price,
        priceCurrency: "AED",
        priceSpecification: { "@type": "PriceSpecification", minPrice: c.price, priceCurrency: "AED" },
      })),
    },
  };
}

export function articleSchema(post: BlogPost, settings: SiteSettings) {
  const url = absoluteUrl(`/blog/${post.slug}`);
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: plainText(post.excerpt, 200),
    image: post.coverImage ? [absoluteUrl(mediaUrl(post.coverImage))] : undefined,
    datePublished: post.publishedAt.toISOString(),
    dateModified: post.updatedAt.toISOString(),
    author: { "@type": "Person", name: post.author },
    publisher: { "@id": ORG_ID, "@type": "Organization", name: settings.SITE_NAME, logo: { "@type": "ImageObject", url: absoluteUrl(mediaUrl(settings.SITE_LOGO)) } },
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    articleSection: post.category,
  };
}

export function faqSchema(faqs: { question: string; answer: string }[]) {
  if (!faqs.length) return null;
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.question, acceptedAnswer: { "@type": "Answer", text: plainText(f.answer, 1000) } })),
  };
}

export function itemListSchema(urls: string[], name?: string) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name,
    itemListElement: urls.map((url, i) => ({ "@type": "ListItem", position: i + 1, url: absoluteUrl(url) })),
  };
}
