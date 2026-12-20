import type { WebsiteContent } from "./settings";

/**
 * The Website page's draft, as pure functions.
 *
 * A draft is stored as one JSON object whose keys are the `shop_settings`
 * column names, so publishing is "copy these columns" and the storefront can
 * lay a draft over the live row with a plain object spread. Everything that
 * needs to be provable without a database — the field list, the clean-up, the
 * link rule, the "what changed" summary — lives here.
 */

type Scalar = string | boolean | null;
export type DraftJson = Record<string, Scalar>;

const TEXT_KEYS = [
  ["announcementEn", "announcement_en", "Announcement (English)"],
  ["announcementSw", "announcement_sw", "Announcement (Kiswahili)"],
  ["heroHeadingEn", "hero_heading_en", "Headline (English)"],
  ["heroHeadingSw", "hero_heading_sw", "Headline (Kiswahili)"],
  ["heroSubEn", "hero_sub_en", "Supporting line (English)"],
  ["heroSubSw", "hero_sub_sw", "Supporting line (Kiswahili)"],
  ["heroCtaLabelEn", "hero_cta_label_en", "Button words (English)"],
  ["heroCtaLabelSw", "hero_cta_label_sw", "Button words (Kiswahili)"],
  ["heroCtaHref", "hero_cta_href", "Where the button goes"],
  ["promoBannerEn", "promo_banner_en", "Promotion (English)"],
  ["promoBannerSw", "promo_banner_sw", "Promotion (Kiswahili)"],
] as const;

const FLAG_KEYS = [
  ["showAnnouncement", "show_announcement", "Show the strip"],
  ["promoBannerVisible", "promo_banner_visible", "Show the promotion band"],
  ["showCategories", "show_categories", "Shop by need"],
  ["showBestSellers", "show_best_sellers", "Best sellers"],
  ["showFeatured", "show_featured", "Featured products and Surfex video"],
  ["showCategoryGrids", "show_category_grids", "Category product rows"],
  ["showTrust", "show_trust", "Why Jojo"],
  ["showDeliveryBanner", "show_delivery_banner", "Closing band"],
  ["showBrands", "show_brands", "Brand logos"],
  ["showHowItWorks", "show_how_it_works", "How ordering works"],
] as const;

/** Every column a draft carries. Must match jojo_website_draft_keys() in SQL. */
export const DRAFT_COLUMNS: readonly string[] = [
  ...TEXT_KEYS.map((key) => key[1]),
  ...FLAG_KEYS.map((key) => key[1]),
];

const clean = (value: string | null | undefined): string | null => {
  const trimmed = (value ?? "").trim();
  return trimmed === "" ? null : trimmed;
};

/** A homepage button may only lead somewhere on this website. */
export function hrefProblem(href: string | null | undefined): string | null {
  const value = clean(href);
  if (value && (!value.startsWith("/") || value.startsWith("//") || value.includes("\\") || /[\r\n\t]/.test(value))) {
    return "The button link has to be a page on this website, starting with /.";
  }
  return null;
}

export function contentToDraft(content: WebsiteContent): DraftJson {
  const out: DraftJson = {};
  for (const [camel, column] of TEXT_KEYS) out[column] = clean(content[camel]);
  for (const [camel, column] of FLAG_KEYS) out[column] = content[camel] === true;
  return out;
}

/** A draft laid over the live content. Anything the draft lacks stays live. */
export function draftToContent(draft: unknown, live: WebsiteContent): WebsiteContent {
  const source = (draft && typeof draft === "object" ? draft : {}) as Record<string, unknown>;
  const next: WebsiteContent = { ...live };
  for (const [camel, column] of TEXT_KEYS) {
    const value = source[column];
    if (typeof value === "string" || value === null) (next as unknown as Record<string, unknown>)[camel] = value;
  }
  for (const [camel, column] of FLAG_KEYS) {
    const value = source[column];
    if (typeof value === "boolean") (next as unknown as Record<string, unknown>)[camel] = value;
  }
  return next;
}

/** The plain-English name of a stored column, for audit summaries. */
export function columnLabel(column: string): string {
  return [...TEXT_KEYS, ...FLAG_KEYS].find((key) => key[1] === column)?.[2] ?? column;
}

/** The stored columns whose draft value differs from live (the screen names them in its own language). */
export function changedColumns(live: WebsiteContent, draft: WebsiteContent): string[] {
  const a = contentToDraft(live);
  const b = contentToDraft(draft);
  return [...TEXT_KEYS, ...FLAG_KEYS].map((key) => key[1] as string).filter((column) => a[column] !== b[column]);
}

/** Plain-English names of the fields whose draft value differs from live. */
export function changedFieldLabels(live: WebsiteContent, draft: WebsiteContent): string[] {
  const a = contentToDraft(live);
  const b = contentToDraft(draft);
  const labels: string[] = [];
  for (const [, column, label] of [...TEXT_KEYS, ...FLAG_KEYS]) {
    if (a[column] !== b[column]) labels.push(label);
  }
  return labels;
}
