import { expect, it } from "vitest";
import { CAMPAIGNS } from "@/lib/analytics/campaign";
import { en } from "@/lib/i18n/dictionaries/en";
import { sw } from "@/lib/i18n/dictionaries/sw";
import { campaignRate, campaignRows } from "./campaigns";

it("names exactly the fixed list in English and Kiswahili", () => {
  for (const dict of [en, sw]) {
    expect(Object.keys(dict.journey.campaigns).sort()).toEqual([...CAMPAIGNS].sort());
    for (const label of Object.values(dict.journey.campaigns)) expect(label.trim()).not.toBe("");
  }
});

it("shows a rate only with 30 sessions and 5 of each outcome (plan §3.2)", () => {
  expect(campaignRate(29, 10)).toEqual({ ok: false, reason: "sessions", count: 29, needed: 30 });
  expect(campaignRate(0, 0)).toEqual({ ok: false, reason: "sessions", count: 0, needed: 30 });
  expect(campaignRate(420, 4)).toEqual({ ok: false, reason: "orders", count: 4, needed: 5 });
  expect(campaignRate(30, 26)).toEqual({ ok: false, reason: "without", count: 4, needed: 5 });
  expect(campaignRate(30, 5)).toEqual({ ok: true, rate: 5 / 30 });
  expect(campaignRate(420, 16)).toEqual({ ok: true, rate: 16 / 420 });
  // The plan's own example: 35 flyer visits is "too early", whatever the orders.
  expect(campaignRate(35, 1).ok).toBe(false);
});

it("keeps the database order and adds untagged sessions from the same totals", () => {
  const rows = campaignRows([
    { campaign: "wa-status", sessions: 420, sessions_with_order: 16 },
    { campaign: "flyer-qr", sessions: 35, sessions_with_order: 1 },
  ], { sessions: 1435, sessions_with_order: 38 });
  expect(rows.map(row => [row.campaign, row.sessions, row.orders, row.rate.ok])).toEqual([
    ["wa-status", 420, 16, true], ["flyer-qr", 35, 1, false], [null, 980, 21, true],
  ]);
});

it("never invents untagged sessions or more orders than sessions", () => {
  const tagged = [{ campaign: "tiktok" as const, sessions: 3, sessions_with_order: 1 }];
  // A campaign filter: every session is tagged, so no untagged row.
  expect(campaignRows(tagged, { sessions: 3, sessions_with_order: 1 })).toHaveLength(1);
  // Totals unavailable: tagged rows only.
  expect(campaignRows(tagged, null)).toHaveLength(1);
  // Inconsistent totals are clamped rather than shown as negative or impossible.
  expect(campaignRows(tagged, { sessions: 2, sessions_with_order: 9 })).toHaveLength(1);
  expect(campaignRows([], { sessions: 4, sessions_with_order: 9 })).toEqual([
    { campaign: null, sessions: 4, orders: 4, rate: { ok: false, reason: "sessions", count: 4, needed: 30 } },
  ]);
  expect(campaignRows([], { sessions: 0, sessions_with_order: 0 })).toEqual([]);
});
