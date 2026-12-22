/**
 * Site-wide settings stored in the Setting table and edited in
 * Admin → Site settings. Safe to import from client components.
 *
 * Text that visitors read in both languages (tagline, footer text, chat
 * widget) lives in the "global" page document instead, which has Arabic.
 */

export const SETTING_FIELDS = {
  // Branding
  SITE_NAME: { group: "branding", label: "Site name", type: "text" },
  LEGAL_NAME: { group: "branding", label: "Company name (footer copyright, invoices)", type: "text" },
  SITE_LOGO: { group: "branding", label: "Logo", type: "image" },
  LOGO_SIZE_MOBILE: { group: "branding", label: "Logo size on phones (height)", type: "size", min: 24, max: 96 },
  LOGO_SIZE_DESKTOP: { group: "branding", label: "Logo size on computers (height)", type: "size", min: 24, max: 140 },
  SITE_FAVICON: { group: "branding", label: "Favicon / app icon (square PNG, 512×512)", type: "image" },
  BRAND_GOLD: { group: "branding", label: "Gold accent (buttons, highlights)", type: "color" },
  BRAND_DARK: { group: "branding", label: "Dark colour (text, dark sections, footer)", type: "color" },
  BRAND_BACKGROUND: { group: "branding", label: "Page background", type: "color" },
  DEFAULT_OG_IMAGE: { group: "branding", label: "Social share image: homepage and pages without their own photo (1200×630)", type: "image" },

  // Contact
  PHONE: { group: "contact", label: "Phone number (calls)", type: "text" },
  WHATSAPP: { group: "contact", label: "WhatsApp number", type: "text" },
  EMAIL: { group: "contact", label: "Email address", type: "text" },
  ADDRESS: { group: "contact", label: "Address (English)", type: "textarea" },
  ADDRESS_AR: { group: "contact", label: "Address (Arabic)", type: "textarea", dir: "rtl" },
  MAP_URL: { group: "contact", label: "Google Maps link (business profile)", type: "url" },
  GEO_LAT: { group: "contact", label: "Latitude", type: "text" },
  GEO_LNG: { group: "contact", label: "Longitude", type: "text" },
  OPEN_24_7: { group: "contact", label: "Open 24/7", type: "boolean" },
  OPENING_HOURS: { group: "contact", label: "Opening hours when not 24/7, e.g. Mon–Sun 08:00–22:00", type: "text" },
  WHATSAPP_MESSAGE: { group: "contact", label: "Default WhatsApp message", type: "textarea" },
  LISTING_WHATSAPP: { group: "contact", label: "WhatsApp button on vehicles and tours (each one can override this)", type: "boolean" },
  LISTING_CALL: { group: "contact", label: "Call button on vehicles (cards and vehicle pages)", type: "boolean" },
  WHATSAPP_LISTING_MESSAGE: {
    group: "contact",
    label: "WhatsApp message from a vehicle or tour ({name}, {price} and {link} are filled in)",
    type: "textarea",
  },

  // Social
  SOCIAL_INSTAGRAM: { group: "social", label: "Instagram URL", type: "url" },
  SOCIAL_FACEBOOK: { group: "social", label: "Facebook URL", type: "url" },
  SOCIAL_TIKTOK: { group: "social", label: "TikTok URL", type: "url" },
  SOCIAL_YOUTUBE: { group: "social", label: "YouTube URL", type: "url" },
  SOCIAL_X: { group: "social", label: "X (Twitter) URL", type: "url" },

  // SEO & tracking
  TITLE_SUFFIX: { group: "seo", label: "Added after page titles", type: "text" },
  PRICE_RANGE: { group: "seo", label: "Price range for Google (e.g. AED 180 – AED 5,000)", type: "text" },
  GA_ID: { group: "seo", label: "Google Analytics 4 measurement ID (G-XXXX)", type: "text" },
  GSC_VERIFICATION: { group: "seo", label: "Google Search Console verification code", type: "text" },
  BING_VERIFICATION: { group: "seo", label: "Bing Webmaster verification code", type: "text" },

  // Languages
  ARABIC_ENABLED: { group: "languages", label: "Arabic language switch on the website", type: "boolean" },
} as const satisfies Record<string, { group: SettingGroup; label: string; type: SettingType; dir?: "rtl"; min?: number; max?: number }>;

export type SettingGroup = "branding" | "contact" | "social" | "seo" | "languages";
export type SettingType = "text" | "textarea" | "image" | "color" | "url" | "boolean" | "size";
export type SettingKey = keyof typeof SETTING_FIELDS;

export const SETTING_GROUPS: { id: SettingGroup; label: string; hint: string }[] = [
  { id: "branding", label: "Branding", hint: "Name, logo, colours and the image used when pages are shared." },
  { id: "contact", label: "Contact & WhatsApp", hint: "Used in the header, footer, buttons and Google's business data." },
  { id: "social", label: "Social profiles", hint: "Shown in the footer only when filled in." },
  { id: "seo", label: "SEO & tracking", hint: "Analytics and search console verification." },
  { id: "languages", label: "Languages", hint: "Turn the Arabic version of the website on or off." },
];

export const SETTING_DEFAULTS: Record<SettingKey, string> = {
  SITE_NAME: "Boganti",
  LEGAL_NAME: "Boganti Luxury Rentals",
  SITE_LOGO: "/media/logo-new.jpg",
  LOGO_SIZE_MOBILE: "52",
  LOGO_SIZE_DESKTOP: "60",
  SITE_FAVICON: "/media/favicon.png",
  BRAND_GOLD: "#EEAD2B",
  BRAND_DARK: "#161514",
  BRAND_BACKGROUND: "#F9F7F5",
  DEFAULT_OG_IMAGE: "/media/hero-desert.jpg",
  PHONE: "+971586899829",
  WHATSAPP: "+971586899829",
  EMAIL: "info@boganti.ae",
  ADDRESS: "Dubai, United Arab Emirates",
  ADDRESS_AR: "دبي، الإمارات العربية المتحدة",
  MAP_URL: "",
  GEO_LAT: "",
  GEO_LNG: "",
  OPEN_24_7: "true",
  OPENING_HOURS: "",
  WHATSAPP_MESSAGE: "Hi, I'd like to book a luxury vehicle. Can you help me?",
  LISTING_WHATSAPP: "true",
  LISTING_CALL: "true",
  WHATSAPP_LISTING_MESSAGE: "Hi Boganti, I'm interested in the {name} ({price}). {link}",
  SOCIAL_INSTAGRAM: "",
  SOCIAL_FACEBOOK: "",
  SOCIAL_TIKTOK: "",
  SOCIAL_YOUTUBE: "",
  SOCIAL_X: "",
  TITLE_SUFFIX: "Boganti Dubai",
  PRICE_RANGE: "AED 180 – AED 9,000",
  GA_ID: "",
  GSC_VERIFICATION: "",
  BING_VERIFICATION: "",
  ARABIC_ENABLED: "true",
};

export type SiteSettings = Record<SettingKey, string> & {
  arabicEnabled: boolean;
  open247: boolean;
  /** Site default for the WhatsApp button on vehicles and tours. */
  listingWhatsapp: boolean;
  listingCall: boolean;
  /** Logo height in pixels. */
  logoHeight: { mobile: number; desktop: number };
  socialLinks: { network: "Instagram" | "Facebook" | "TikTok" | "YouTube" | "X"; url: string }[];
};

const BOOLEAN_KEYS = ["ARABIC_ENABLED", "OPEN_24_7", "LISTING_WHATSAPP", "LISTING_CALL"] as const;

/** A size setting as whole pixels inside its allowed range. */
function sizeValue(key: "LOGO_SIZE_MOBILE" | "LOGO_SIZE_DESKTOP", value: string): number {
  const { min, max } = SETTING_FIELDS[key];
  return Math.min(max, Math.max(min, Math.round(Number(value)) || Number(SETTING_DEFAULTS[key])));
}

export function parseSettings(map: Record<string, string>): SiteSettings {
  const raw = {} as Record<SettingKey, string>;
  for (const key of Object.keys(SETTING_DEFAULTS) as SettingKey[]) {
    const v = map[key];
    raw[key] = v !== undefined && v !== null && v.trim() !== "" ? v : SETTING_DEFAULTS[key];
  }
  for (const key of BOOLEAN_KEYS) if (map[key] === "false" || map[key] === "true") raw[key] = map[key];
  // Optional fields keep an explicit empty value from the database.
  for (const key of ["SOCIAL_INSTAGRAM", "SOCIAL_FACEBOOK", "SOCIAL_TIKTOK", "SOCIAL_YOUTUBE", "SOCIAL_X", "MAP_URL", "EMAIL"] as const) {
    if (key in map) raw[key] = map[key] ?? "";
  }
  const socialLinks = (
    [
      ["Instagram", raw.SOCIAL_INSTAGRAM],
      ["Facebook", raw.SOCIAL_FACEBOOK],
      ["TikTok", raw.SOCIAL_TIKTOK],
      ["YouTube", raw.SOCIAL_YOUTUBE],
      ["X", raw.SOCIAL_X],
    ] as const
  )
    .filter(([, url]) => !!url)
    .map(([network, url]) => ({ network, url }));

  return {
    ...raw,
    arabicEnabled: raw.ARABIC_ENABLED !== "false",
    open247: raw.OPEN_24_7 !== "false",
    listingWhatsapp: raw.LISTING_WHATSAPP !== "false",
    listingCall: raw.LISTING_CALL !== "false",
    logoHeight: { mobile: sizeValue("LOGO_SIZE_MOBILE", raw.LOGO_SIZE_MOBILE), desktop: sizeValue("LOGO_SIZE_DESKTOP", raw.LOGO_SIZE_DESKTOP) },
    socialLinks,
  };
}

/** "#EEAD2B" -> "40 85% 55%" for CSS variables used by Tailwind */
export function hexToHslTriplet(hex: string | null | undefined): string | null {
  const hsl = hexToHsl(hex);
  return hsl ? `${hsl[0]} ${hsl[1]}% ${hsl[2]}%` : null;
}

export function hexToHsl(hex: string | null | undefined): [number, number, number] | null {
  if (!hex) return null;
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return null;
  const n = parseInt(m[1], 16);
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
  }
  return [Math.round(h), Math.round(s * 100), Math.round(l * 100)];
}

/** Logo height and the header height that fits it, on phones and from 768px up. */
export function logoCss({ logoHeight }: Pick<SiteSettings, "logoHeight">): string {
  const vars = (h: number) => `html:root{--logo-h:${h}px;--header-h:${Math.max(76, h + 16)}px}`;
  return `${vars(logoHeight.mobile)}@media(min-width:768px){${vars(logoHeight.desktop)}}`;
}

/** CSS variables for the brand colours chosen in the admin. */
export function themeCss(settings: Pick<SiteSettings, "BRAND_GOLD" | "BRAND_DARK" | "BRAND_BACKGROUND">): string {
  const vars: string[] = [];
  const gold = hexToHsl(settings.BRAND_GOLD);
  if (gold) {
    const [h, s, l] = gold;
    vars.push(`--gold:${h} ${s}% ${l}%`, `--accent:${h} ${s}% ${l}%`, `--ring:${h} ${s}% ${l}%`);
    vars.push(`--gold-light:${h + 2} ${Math.min(100, s + 15)}% ${Math.min(92, l + 30)}%`);
    vars.push(`--gold-dark:${h - 2} ${Math.max(0, s - 10)}% ${Math.max(15, l - 15)}%`);
  }
  const dark = hexToHslTriplet(settings.BRAND_DARK);
  if (dark) vars.push(`--primary:${dark}`, `--foreground:${dark}`, `--ink:${dark}`);
  const bg = hexToHslTriplet(settings.BRAND_BACKGROUND);
  if (bg) vars.push(`--background:${bg}`);
  return vars.length ? `:root{${vars.join(";")}}` : "";
}
