import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { getDictionary } from "@/lib/i18n";
import { emptyTrackState, type TrackState, type TrackedOrder } from "./state";
import { withUnavailableFallback } from "./track-lookup";

/** Audit S6 part a: Track Order with no connection keeps the page and says so in its language. */

const form = (locale?: string) => {
  const data = new FormData();
  data.set("orderNumber", "JU-000008");
  data.set("phone", "0712 884 210");
  if (locale) data.set("locale", locale);
  return data;
};
const offline = async (): Promise<TrackState> => { throw new TypeError("Failed to fetch"); };
const order = { order_number: "JU-000008", state: "new", items: [] } as unknown as TrackedOrder;

describe("Track Order lookup with no connection", () => {
  it("passes a found order through unchanged", async () => {
    const found: TrackState = { error: null, order };
    await expect(withUnavailableFallback(async () => found)(emptyTrackState, form("en"))).resolves.toBe(found);
  });

  it("passes the server's own answers (not found, invalid phone) through unchanged", async () => {
    for (const locale of ["en", "sw"] as const) {
      const t = getDictionary(locale).track;
      for (const error of [t.notFound, t.invalidPhone]) {
        const answer: TrackState = { error, order: null };
        await expect(withUnavailableFallback(async () => answer)(emptyTrackState, form(locale))).resolves.toBe(answer);
      }
    }
  });

  it.each([["en"], ["sw"]] as const)("a failed call answers with the existing 'could not look that up' message in %s", async (locale) => {
    const result = await withUnavailableFallback(offline)(emptyTrackState, form(locale));
    // The same string the server sends for a failed read, so TrackOrderView shows its Try Again button.
    expect(result).toEqual({ error: getDictionary(locale).track.unavailable, order: null });
  });

  it("falls back to English when the form carries no language", async () => {
    const result = await withUnavailableFallback(offline)(emptyTrackState, form());
    expect(result.error).toBe(getDictionary("en").track.unavailable);
  });

  it("does not hide a previous result: a failed retry clears the stale order", async () => {
    const result = await withUnavailableFallback(offline)({ error: null, order }, form("en"));
    expect(result.order).toBeNull();
  });
});

describe("wiring", () => {
  const read = (path: string) => readFileSync(new URL(`../../../${path}`, import.meta.url), "utf8");

  it("TrackOrderView uses the guarded lookup in the browser and the server action on the server", () => {
    const view = read("src/views/TrackOrderView.tsx");
    expect(view).toContain('const lookUpOrder = typeof window === "undefined" ? trackOrderAction : withUnavailableFallback(trackOrderAction);');
    expect(view).toContain("useActionState(lookUpOrder, emptyTrackState)");
    expect(view).not.toContain("useActionState(trackOrderAction");
  });

  it("the storefront loads the error page's styles with every page, so it is styled offline", () => {
    expect(read("src/views/StorefrontLayout.tsx")).toContain('import "@/components/ui/recovery.css";');
    for (const page of ["src/app/(en)/error.tsx", "src/app/(sw)/sw/error.tsx"]) expect(read(page)).toContain("PageRecovery");
  });
});
