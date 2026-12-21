import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";
import { CAMPAIGNS, campaignFor, campaignLabel, isCampaign } from "./campaign";

const shop = new URL("https://shop.example/sw/shop");
const tagged = (query: string) => new URL("?" + query, shop);

it("keeps the plan's fixed list, ending in other", () => {
  expect(CAMPAIGNS).toEqual(["wa-status", "wa-broadcast", "wa-chat", "wa-order", "instagram-bio",
    "instagram-post", "tiktok", "facebook", "flyer-qr", "bag-qr", "other"]);
  for (const label of CAMPAIGNS) expect(campaignLabel(label)).toBe(label);
});

it("forgives case, spaces and underscores but turns anything else into other, never text", () => {
  expect(campaignLabel(" WA_Status ")).toBe("wa-status");
  expect(campaignLabel("Flyer QR")).toBe("flyer-qr");
  for (const value of ["whatsapp", "Asha +255 712 234 567", "asha@example.test", "<script>", "wa-status!",
    "x".repeat(500), "wa-statuś"]) {
    expect(campaignLabel(value)).toBe("other");
  }
  for (const blank of [null, undefined, "", "   "]) expect(campaignLabel(blank)).toBeNull();
  expect(isCampaign("other")).toBe(true);
  expect(isCampaign("Other")).toBe(false);
  expect(isCampaign(3)).toBe(false);
});

it("reads src first, then utm_source, from the landing address", () => {
  expect(campaignFor(tagged("src=wa-status"))).toBe("wa-status");
  expect(campaignFor(tagged("src=tiktok&utm_source=facebook"))).toBe("tiktok");
  expect(campaignFor(tagged("utm_source=facebook"))).toBe("facebook");
  expect(campaignFor(tagged("utm_source=newsletter"))).toBe("other");
  expect(campaignFor(tagged("src=&utm_source=bag-qr"))).toBe("bag-qr");
  expect(campaignFor(tagged("src=private%20name"))).toBe("other");
  expect(campaignFor(tagged("q=soap"))).toBeNull();
  expect(campaignFor(shop)).toBeNull();
});

it("matches every list written out in the S0c migration", () => {
  const file = fileURLToPath(new URL("../../../supabase/migrations/20261221180000_web_campaigns.sql", import.meta.url));
  const sql = readFileSync(file, "utf8");
  const lists = [...sql.matchAll(/in \(\s*('wa-status'[^)]*)\)/g)]
    .map(match => [...match[1].matchAll(/'([^']+)'/g)].map(value => value[1]));
  // The column check and the ingestion function.
  expect(lists).toHaveLength(2);
  for (const list of lists) expect(list).toEqual([...CAMPAIGNS]);
});
