import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CAMPAIGNS, type Campaign } from "@/lib/analytics/campaign";
import { createTracker } from "@/lib/analytics/tracker";
import { shareLink, type SharePage } from "./share-link";

const origin = "https://shop.example";

it("builds each kind of page with the language prefix and the src label", () => {
  expect(shareLink(origin, { kind: "shop" }, "wa-status", "en")).toBe("https://shop.example/shop?src=wa-status");
  expect(shareLink(origin, { kind: "shop" }, "wa-status", "sw")).toBe("https://shop.example/sw/shop?src=wa-status");
  expect(shareLink(origin, { kind: "category", slug: "laundry-care" }, "flyer-qr", "sw"))
    .toBe("https://shop.example/sw/shop?category=laundry-care&src=flyer-qr");
  expect(shareLink(origin, { kind: "product", slug: "bubbles-shower-gel-aqua-splash-5lt" }, "tiktok", "en"))
    .toBe("https://shop.example/product/bubbles-shower-gel-aqua-splash-5lt?src=tiktok");
});

it("keeps only the origin of the base address", () => {
  expect(shareLink("http://127.0.0.1:3187/admin/more/analytics/website-journey?from=x#top", { kind: "shop" }, "bag-qr", "sw"))
    .toBe("http://127.0.0.1:3187/sw/shop?src=bag-qr");
  expect(shareLink("https://shop.example/", { kind: "shop" }, "other", "en")).toBe("https://shop.example/shop?src=other");
});

it("refuses labels off the fixed list, unsafe pages and non-web addresses", () => {
  expect(() => shareLink(origin, { kind: "shop" }, "whatsapp" as Campaign, "en")).toThrow();
  for (const slug of ["", "../admin", "Soap", "a b", "x?src=tiktok", "-x"]) {
    expect(() => shareLink(origin, { kind: "product", slug }, "tiktok", "en")).toThrow();
    expect(() => shareLink(origin, { kind: "category", slug }, "tiktok", "en")).toThrow();
  }
  expect(() => shareLink("javascript:alert(1)", { kind: "shop" }, "tiktok", "en")).toThrow();
});

/** The copied link, opened in a fresh tab, is recorded as that tagged link in that language. */
describe("a copied link opened in a fresh tab", () => {
  const sent = vi.fn<typeof fetch>();
  const tab = new Map<string, string>();
  beforeEach(() => {
    vi.useFakeTimers();
    tab.clear();
    sent.mockReset().mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal("window", { innerWidth: 390 });
    vi.stubGlobal("document", { referrer: "https://wa.me/" });
    vi.stubGlobal("sessionStorage", { getItem: (k: string) => tab.get(k), setItem: (k: string, v: string) => tab.set(k, v) });
    vi.stubGlobal("navigator", {});
    vi.stubGlobal("fetch", sent);
  });
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

  const pages: [SharePage, string][] = [
    [{ kind: "shop" }, "/shop"],
    [{ kind: "category", slug: "laundry-care" }, "/shop"],
    [{ kind: "product", slug: "bubbles-shower-gel-aqua-splash-5lt" }, "/product"],
  ];
  it.each(CAMPAIGNS.flatMap(campaign => (["en", "sw"] as const).flatMap(locale =>
    pages.map(([page, path]) => ({ campaign, locale, page, path })))))(
    "$campaign · $locale · $page.kind lands as that tagged link",
    ({ campaign, locale, page, path }) => {
      vi.stubGlobal("location", new URL(shareLink(origin, page, campaign, locale)));
      const tracker = createTracker();
      tracker.track({ event: "page_view" });
      tracker.flush();
      expect(JSON.parse(String(sent.mock.calls[0][1]?.body))).toMatchObject({
        source: "campaign", campaign,
        events: [{ event: "session_start", locale, path }, { event: "page_view", locale, path }],
      });
    });
});
