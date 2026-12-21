import "server-only";
import { hoursSchema, type Hours } from "./order-speed";
import type { SocialLinks } from "@/lib/socials";

import { getServerSupabase } from "@/lib/supabase/server";
import { publicStorageUrl } from "@/lib/supabase/public";
import { draftToContent } from "./website-draft";

/**
 * The shop's own settings: the words on the homepage, and how to reach the shop.
 *
 * Read through the caller's session. `shop_settings` is publicly readable —
 * the storefront needs the announcement and the hero — and writable only by an
 * Owner, which is a policy in the database rather than a check here.
 *
 * EVERY CONTACT FIELD STARTS NULL AND STAYS NULL UNTIL IBRAHIM PROVIDES IT.
 * A phone number that reaches nobody is worse than a visibly missing one: the
 * missing one gets fixed before launch, the plausible one gets discovered by a
 * customer.
 */

export interface WebsiteContent {
  announcementEn: string | null;
  announcementSw: string | null;
  showAnnouncement: boolean;
  heroHeadingEn: string | null;
  heroHeadingSw: string | null;
  heroSubEn: string | null;
  heroSubSw: string | null;
  heroCtaLabelEn: string | null;
  heroCtaLabelSw: string | null;
  heroCtaHref: string | null;
  promoBannerEn: string | null;
  promoBannerSw: string | null;
  promoBannerVisible: boolean;
  showCategories: boolean;
  showBestSellers: boolean;
  showFeatured: boolean;
  showCategoryGrids: boolean;
  showTrust: boolean;
  showDeliveryBanner: boolean;
  showBrands: boolean;
  showHowItWorks: boolean;
  categoryOrder: string[] | null;
}

export interface BusinessSettings {
  whatsappE164: string | null;
  phoneE164: string | null;
  contactEmail: string | null;
  addressLine: string | null;
  socials?: SocialLinks;
  logoMediaId: string | null;
  /** Public address of the uploaded logo, for the preview. Null when none. */
  logoUrl?: string | null;
}

export interface ReservationSettings {
  warningMinutes: number | null;
  expiryMinutes: number | null;
}

export interface ShopSettings {
  hours?: Hours | null;
  updatedAt?: string;
  website: WebsiteContent;
  business: BusinessSettings;
  reservation: ReservationSettings;
}

const SELECT = `
  updated_at, opening_hours,
  announcement_en, announcement_sw, show_announcement,
  hero_heading_en, hero_heading_sw, hero_sub_en, hero_sub_sw,
  hero_cta_label_en, hero_cta_label_sw, hero_cta_href,
  promo_banner_en, promo_banner_sw, promo_banner_visible,
  show_categories, show_best_sellers, show_featured, show_category_grids,
  show_trust, show_delivery_banner, show_brands, show_how_it_works,
  category_order,
  whatsapp_e164, phone_e164, contact_email, address_line, logo_media_id, instagram_url, facebook_url, tiktok_url,
  reservation_warning_minutes, reservation_expiry_minutes
`;

export async function getShopSettings(): Promise<ShopSettings> {
  const supabase = await getServerSupabase();
  const { data, error } = await supabase.from("shop_settings").select(SELECT).eq("id", true).maybeSingle();

  if (error || !data) throw new Error("Could not load shop settings. Please try again.");

  let logoUrl: string | null = null;
  if (data.logo_media_id) {
    const { data: asset } = await supabase
      .from("media_assets")
      .select("storage_bucket, storage_path")
      .eq("id", data.logo_media_id)
      .maybeSingle();
    if (asset) logoUrl = publicStorageUrl(asset.storage_bucket, asset.storage_path);
  }

  return {
    updatedAt: data.updated_at,
    hours: hoursSchema.safeParse(data.opening_hours).data ?? null,
    website: {
      announcementEn: data.announcement_en,
      announcementSw: data.announcement_sw,
      showAnnouncement: data.show_announcement,
      heroHeadingEn: data.hero_heading_en,
      heroHeadingSw: data.hero_heading_sw,
      heroSubEn: data.hero_sub_en,
      heroSubSw: data.hero_sub_sw,
      heroCtaLabelEn: data.hero_cta_label_en,
      heroCtaLabelSw: data.hero_cta_label_sw,
      heroCtaHref: data.hero_cta_href,
      promoBannerEn: data.promo_banner_en,
      promoBannerSw: data.promo_banner_sw,
      promoBannerVisible: data.promo_banner_visible,
      showCategories: data.show_categories,
      showBestSellers: data.show_best_sellers,
      showFeatured: data.show_featured,
      showCategoryGrids: data.show_category_grids,
      showTrust: data.show_trust,
      showDeliveryBanner: data.show_delivery_banner,
      showBrands: data.show_brands,
      showHowItWorks: data.show_how_it_works,
      categoryOrder: data.category_order,
    },
    business: {
      whatsappE164: data.whatsapp_e164,
      phoneE164: data.phone_e164,
      contactEmail: data.contact_email,
      addressLine: data.address_line,
      socials: { Instagram: data.instagram_url, Facebook: data.facebook_url, TikTok: data.tiktok_url },
      logoMediaId: data.logo_media_id,
      logoUrl,
    },
    reservation: {
      warningMinutes: data.reservation_warning_minutes,
      expiryMinutes: data.reservation_expiry_minutes,
    },
  };
}

export interface WebsiteDraftInfo {
  /** The draft laid over the live content — what the editor shows. */
  content: WebsiteContent;
  /** Version token for the next save, publish or discard. */
  editedAt: string;
  editedBy: string | null;
}

/**
 * The unpublished Website draft, or null when there is none.
 *
 * Read through the caller's session: the table admits only an Owner, so for
 * anyone else this is null whatever is stored.
 */
export async function getWebsiteDraft(live: WebsiteContent): Promise<WebsiteDraftInfo | null> {
  const supabase = await getServerSupabase();
  const { data, error } = await supabase
    .from("site_content_drafts")
    .select("content, edited_at, edited_by_label")
    .eq("id", true)
    .maybeSingle();

  if (error) throw new Error("Could not load the website draft. Please try again.");
  if (!data) return null;
  return { content: draftToContent(data.content, live), editedAt: data.edited_at, editedBy: data.edited_by_label };
}

/**
 * What is still missing before the shop could open.
 *
 * Deliberately computed rather than kept as a checklist somebody has to
 * remember to tick: the answer is whatever the database actually holds.
 */
export function launchGaps(settings: ShopSettings): string[] {
  const gaps: string[] = [];
  if (!settings.business.whatsappE164) gaps.push("WhatsApp number");
  if (!settings.business.phoneE164) gaps.push("Phone number");
  if (!settings.business.contactEmail) gaps.push("Email address");
  if (!settings.business.addressLine) gaps.push("Shop address");
  if (!settings.business.logoMediaId) gaps.push("Logo");
  if (settings.reservation.expiryMinutes === null) gaps.push("How long an unconfirmed order holds stock");
  return gaps;
}
