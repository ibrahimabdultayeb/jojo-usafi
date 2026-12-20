import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { DRAFT_COLUMNS, changedFieldLabels, columnLabel, contentToDraft, draftToContent, hrefProblem } from "./website-draft";
import type { WebsiteContent } from "./settings";

const live: WebsiteContent = {
  announcementEn: "Free delivery", announcementSw: null, showAnnouncement: true,
  heroHeadingEn: "Clean home", heroHeadingSw: null, heroSubEn: null, heroSubSw: null,
  heroCtaLabelEn: null, heroCtaLabelSw: null, heroCtaHref: "/shop",
  promoBannerEn: null, promoBannerSw: null, promoBannerVisible: false,
  showCategories: true, showBestSellers: true, showFeatured: true, showCategoryGrids: true,
  showTrust: true, showDeliveryBanner: true, showBrands: true, showHowItWorks: true,
  categoryOrder: ["laundry"],
};

describe("website draft", () => {
  it("carries exactly the columns the database function accepts", () => {
    const sql = readFileSync("supabase/migrations/20261220110000_website_draft_and_logo.sql", "utf8");
    const block = sql.slice(sql.indexOf("jojo_website_draft_keys() returns text[]"), sql.indexOf("revoke execute on function public.jojo_website_draft_keys"));
    const inSql = [...block.matchAll(/'([a-z_]+)'/g)].map((match) => match[1]).sort();
    expect([...DRAFT_COLUMNS].sort()).toEqual(inSql);
    expect(DRAFT_COLUMNS).toHaveLength(21);
  });

  it("never carries the category order, which this page does not edit", () => {
    expect(Object.keys(contentToDraft(live))).not.toContain("category_order");
  });

  it("trims text, turns blanks into null and keeps switches as booleans", () => {
    const draft = contentToDraft({ ...live, announcementEn: "  Hi  ", heroHeadingEn: "   ", showTrust: false });
    expect(draft.announcement_en).toBe("Hi");
    expect(draft.hero_heading_en).toBeNull();
    expect(draft.show_trust).toBe(false);
  });

  it("lays a draft over live content and ignores wrong types", () => {
    const merged = draftToContent({ announcement_en: "New", show_trust: "yes", promo_banner_visible: true, hero_cta_href: 5 }, live);
    expect(merged.announcementEn).toBe("New");
    expect(merged.promoBannerVisible).toBe(true);
    expect(merged.showTrust).toBe(true);
    expect(merged.heroCtaHref).toBe("/shop");
    expect(merged.categoryOrder).toEqual(["laundry"]);
  });

  it("names only the fields that differ", () => {
    expect(changedFieldLabels(live, live)).toEqual([]);
    expect(changedFieldLabels(live, { ...live, announcementEn: "  Free delivery ", showBrands: false })).toEqual(["Brand logos"]);
    expect(columnLabel("promo_banner_visible")).toBe("Show the promotion band");
  });

  it.each(["//evil.example", "https://evil.example", "/a\\b", "/a\tb", "shop"])("refuses the link %s", (href) => {
    expect(hrefProblem(href)).not.toBeNull();
  });

  it.each([null, "", "  ", "/shop", "/sw/shop?category=laundry"])("allows the link %s", (href) => {
    expect(hrefProblem(href)).toBeNull();
  });
});
