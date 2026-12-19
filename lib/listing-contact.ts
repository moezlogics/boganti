/**
 * WhatsApp and call buttons on vehicles and tours.
 *
 * Admin → Site settings → Contact sets the site default (LISTING_WHATSAPP,
 * LISTING_CALL). Each vehicle and package can override the WhatsApp button
 * with its own "whatsappButton" field: "show", "hide", or empty for the default.
 */
import type { SiteSettings } from "@/lib/settings";
import { absoluteUrl } from "@/lib/url";
import { money } from "@/lib/utils";
import { fillTemplate, telLink, waLink } from "@/lib/whatsapp";

type Choice = string | null | undefined;

export function showsWhatsapp(choice: Choice, settings: Pick<SiteSettings, "listingWhatsapp">): boolean {
  if (choice === "show") return true;
  if (choice === "hide") return false;
  return settings.listingWhatsapp;
}

type VehicleLike = { name: string; slug: string; whatsappButton?: Choice; pricePerDay?: number | null; price30Min?: number | null };
type PackageLike = {
  title: string;
  slug: string;
  whatsappButton?: Choice;
  price?: number | null;
  priceUnit?: string | null;
  priceLabel?: string | null;
};

export function vehiclePriceText(v: Pick<VehicleLike, "pricePerDay" | "price30Min">): string {
  if (v.pricePerDay) return `AED ${money(v.pricePerDay)}/day`;
  if (v.price30Min) return `AED ${money(v.price30Min)} / 30 min`;
  return "";
}

export function packagePriceText(p: Pick<PackageLike, "price" | "priceUnit" | "priceLabel">): string {
  if (p.price) return `AED ${money(p.price)}${p.priceUnit ? ` ${p.priceUnit.trim()}` : ""}`;
  return p.priceLabel?.trim() || "";
}

function message(settings: SiteSettings, name: string, price: string, path: string): string {
  return fillTemplate(settings.WHATSAPP_LISTING_MESSAGE, { name, price, link: absoluteUrl(path) });
}

/** Link builders for one page render: `links.vehicle(v)` / `links.pkg(p)` give a wa.me link or null. */
export function listingLinks(settings: SiteSettings) {
  const number = settings.WHATSAPP || settings.PHONE;
  return {
    vehicle(v: VehicleLike): string | null {
      if (!showsWhatsapp(v.whatsappButton, settings)) return null;
      return waLink(number, message(settings, v.name, vehiclePriceText(v), `/vehicle/${v.slug}`));
    },
    pkg(p: PackageLike): string | null {
      if (!showsWhatsapp(p.whatsappButton, settings)) return null;
      return waLink(number, message(settings, p.title, packagePriceText(p), `/booking?type=package&item=${encodeURIComponent(p.slug)}`));
    },
    /** Call button on vehicle pages, or null when switched off. */
    call: settings.listingCall ? telLink(settings.PHONE) : null,
  };
}
