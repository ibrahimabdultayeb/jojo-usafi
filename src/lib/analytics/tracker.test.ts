import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { countsAsCheckout, createTracker, deviceFor, sourceFor } from "./tracker";
import { searchLabel } from "./search";
import { STAFF_DEVICE_KEY } from "./staff-device";

const site = new URL("https://shop.example/sw/shop?q=private");
const send = vi.fn<typeof fetch>();
const storage = new Map<string, string>();
beforeEach(() => {
  vi.useFakeTimers();
  storage.clear();
  send.mockReset().mockResolvedValue(new Response(null, { status: 204 }));
  vi.stubGlobal("window", { innerWidth: 430 });
  vi.stubGlobal("document", { referrer: "https://google.com/?q=private" });
  vi.stubGlobal("location", site);
  vi.stubGlobal("sessionStorage", { getItem: (k: string) => storage.get(k),
    setItem: (k: string,v: string) => storage.set(k,v) });
  vi.stubGlobal("navigator", {});
  vi.stubGlobal("fetch", send);
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

it("classifies the first external host without query strings or lookalike domains", () => {
  expect(sourceFor(site, "")).toBe("direct");
  expect(sourceFor(site, site.href)).toBe("direct");
  expect(sourceFor(site, "https://www.google.co.tz/search?q=test")).toBe("search");
  expect(sourceFor(site, "https://m.facebook.com/share")).toBe("social");
  expect(sourceFor(site, "https://facebook.com.example")).toBe("referral");
  expect(sourceFor(new URL("?utm_source=private",site),"https://twitter.com")).toBe("campaign");
  expect(sourceFor(new URL("?src=wa-status",site),"https://google.com/")).toBe("campaign");
  expect(sourceFor(new URL("?src=",site),"https://google.com/")).toBe("search");
  expect([390,767,768,1023,1024,1920].map(deviceFor)).toEqual(["mobile","mobile","tablet","tablet","desktop","desktop"]);
});

it("starts once per tab, batches by time and sends only safe context", () => {
  const t = createTracker();
  t.track({ event: "page_view" });
  t.track({ event: "search", search_query: "soap", search_results: 0 });
  expect(send).not.toHaveBeenCalled();
  vi.advanceTimersByTime(1500);
  const [endpoint, init] = send.mock.calls[0];
  expect(endpoint).toBe("/api/events");
  expect(init).toMatchObject({ keepalive:true, credentials:"omit", referrerPolicy:"no-referrer" });
  expect(init?.body).not.toContain("private");
  const sent = JSON.parse(String(init?.body));
  expect(sent).toMatchObject({source:"search",device:"mobile",events:[
    { event:"session_start",locale:"sw",path:"/shop" },{event:"page_view"},{event:"search",search_results:0},
  ]});
  const next = createTracker();
  next.track({event:"checkout_start"});
  next.flush();
  expect(JSON.parse(String(send.mock.calls[1][1]?.body))).toMatchObject({
    session_id: sent.session_id, events: [{ event:"checkout_start" }],
  });
});

it("caps batches by encoded bytes as well as count, even on pagehide", () => {
  const t = createTracker();
  for (let i=0; i<41; i++) t.track({ event:"page_view" });
  for (let i=0; i<42; i++) t.track({ event:"search",search_query:"a".repeat(100),search_results:5 });
  t.flush();
  vi.runAllTimers();
  let count = 0;
  for (const [,init] of send.mock.calls) {
    const body = String(init?.body);
    expect(Buffer.byteLength(body)).toBeLessThanOrEqual(4096);
    const size = JSON.parse(body).events.length;
    expect(size).toBeLessThanOrEqual(20);
    count += size;
  }
  expect(count).toBe(84);
});

it.each([{ doNotTrack:"1" },{ globalPrivacyControl:true },{ connection:{ saveData:true } },{ webdriver:true }])(
  "honours privacy, data saving and automation before storage and again at flush", hints => {
    const t = createTracker();
    vi.stubGlobal("navigator", hints);
    t.track({event:"page_view"});
    expect(storage.size).toBe(0);
    vi.stubGlobal("navigator", {});
    t.track({event:"page_view"});
    vi.stubGlobal("navigator", hints);
    t.flush();
    expect(send).not.toHaveBeenCalled();
  },
);

it("records nothing from a staff device, before storage and again at flush", () => {
  const device = new Map<string, string>();
  vi.stubGlobal("localStorage", { getItem: (k: string) => device.get(k) ?? null,
    setItem: (k: string, v: string) => device.set(k, v), removeItem: (k: string) => device.delete(k) });
  device.set(STAFF_DEVICE_KEY, "1");
  const t = createTracker();
  t.track({ event:"page_view" });
  vi.runAllTimers();
  expect(storage.size).toBe(0);
  expect(send).not.toHaveBeenCalled();

  // Queued before the browser was marked (sign-in in another tab): still never sent.
  device.delete(STAFF_DEVICE_KEY);
  t.track({ event:"page_view" });
  device.set(STAFF_DEVICE_KEY, "1");
  t.flush();
  expect(send).not.toHaveBeenCalled();

  // "Counted", chosen in Store Settings, counts like any shopper.
  device.set(STAFF_DEVICE_KEY, "0");
  t.track({ event:"page_view" });
  t.flush();
  expect(send).toHaveBeenCalledTimes(1);
});

const bodyOf = (call: number) => String(send.mock.calls[call][1]?.body);

it("tags a visit that lands on a tagged link for the whole tab, first touch only", () => {
  vi.stubGlobal("location", new URL("https://shop.example/sw/shop?src=wa-status"));
  const landing = createTracker();
  landing.track({ event: "page_view" });
  landing.flush();
  const first = JSON.parse(bodyOf(0));
  expect(first).toMatchObject({ source: "campaign", campaign: "wa-status",
    events: [{ event: "session_start", path: "/shop", locale: "sw" }, { event: "page_view" }] });

  // The next page in the same tab carries another tag: the landing's label still wins.
  vi.stubGlobal("location", new URL("https://shop.example/cart?src=tiktok"));
  const later = createTracker();
  later.track({ event: "page_view" });
  later.flush();
  expect(JSON.parse(bodyOf(1))).toMatchObject({ session_id: first.session_id, source: "campaign", campaign: "wa-status",
    events: [{ event: "page_view", path: "/cart" }] });
});

it("stores an unknown tag as other, never its text, and leaves untagged visits without one", () => {
  // A random UUID can contain the phone fragments checked in both JSON strings.
  const session = { session_id: "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee", source: "campaign", device: "mobile", campaign: "other" };
  vi.stubGlobal("crypto", { randomUUID: () => session.session_id });
  vi.stubGlobal("location", new URL("https://shop.example/shop?src=Asha%20%2B255%20712%20234%20567"));
  const unknown = createTracker();
  unknown.track({ event: "page_view" });
  unknown.flush();
  expect(send).toHaveBeenCalledTimes(1);
  expect(JSON.parse(bodyOf(0))).toEqual({ ...session, events: [
    { event: "session_start", path: "/shop", locale: "en" },
    { event: "page_view", path: "/shop", locale: "en" },
  ] });
  expect(bodyOf(0)).not.toMatch(/Asha|255|712/);
  expect(storage.get("jojo.tab.v1")).not.toMatch(/Asha|255|712/);

  storage.clear();
  vi.stubGlobal("location", site);
  const plain = createTracker();
  plain.track({ event: "page_view" });
  plain.flush();
  const untagged = JSON.parse(bodyOf(1));
  expect(untagged.source).toBe("search");
  expect(untagged).not.toHaveProperty("campaign");
});

it("restores tabs from before tagged links and repairs a tampered label", () => {
  const id = "ce3a5862-aeaa-4560-94a3-0ceb589b62d5";
  storage.set("jojo.tab.v1", JSON.stringify({ session_id: id, source: "direct", device: "mobile" }));
  const older = createTracker();
  older.track({ event: "page_view" });
  older.flush();
  expect(JSON.parse(bodyOf(0))).toEqual({ session_id: id, source: "direct", device: "mobile",
    events: [{ event: "page_view", path: "/shop", locale: "sw" }] });

  storage.set("jojo.tab.v1", JSON.stringify({ session_id: id, source: "direct", device: "mobile", campaign: "Call 0712 234 567" }));
  const tampered = createTracker();
  tampered.track({ event: "page_view" });
  tampered.flush();
  expect(JSON.parse(bodyOf(1))).toMatchObject({ source: "campaign", campaign: "other" });
  expect(bodyOf(1)).not.toMatch(/0712/);
});

it("counts checkout only on the checkout page with something in the cart", () => {
  expect(countsAsCheckout("/checkout", 2)).toBe(true);
  expect(countsAsCheckout("/sw/checkout", 1)).toBe(true);
  expect(countsAsCheckout("/checkout", 0)).toBe(false);
  expect(countsAsCheckout("/sw/checkout", 0)).toBe(false);
  for (const path of ["/cart", "/checkout/x", "/en/checkout", "/"]) expect(countsAsCheckout(path, 3)).toBe(false);
});

it("keeps only shopping vocabulary, normalises and limits search labels", () => {
  expect(searchLabel("  SABUNI  Ya maji ")).toBe("sabuni ya maji");
  expect(searchLabel("soap ".repeat(40))?.length).toBeLessThanOrEqual(100);
  for (const term of ["Asha Mushi","soap 0712 234 567","soap+name@example.test","TSh 50000", "0700000000"]) {
    expect(searchLabel(term)).toBeNull();
  }
});
