/**
 * "What changed" for one week (analytics plan F7, slice S10), as plain data.
 *
 * Pure: no React, no database. It explains a week's movement against the
 * week before, using only parts with enough data by the S1 sample rules:
 *   1. break-downs that are exact identities, never guesses:
 *      product sales = completed orders × average order (Owner and Manager only),
 *      visits that ended in an order = visits × conversion;
 *   2. products and categories whose units moved beyond normal ups and downs;
 *   3. things that happened AT THE SAME TIME: holidays, customer-facing changes
 *      from the Activity Log, and stock-outs of top sellers.
 * It reports what happened together. It never says one thing caused another.
 */
import type { ProgressRow } from "@/lib/admin/progress";
import { compareSamples, holidaysIn, midnight, toInstant, type Sample, type ShopDate } from "@/lib/admin/progress/index";

const DAY_MS = 86_400_000;

/** One line of a completed, paid, non-demo order. `sales` is null for roles that may not see money. */
export type SaleLine = {
  orderId: string; completedAt: string; productId: string | null; name: string; categoryId: string | null;
  quantity: number; sales: number | null;
};
export type Category = { id: string; slug: string; name: string };
/** An Activity Log record, with the product or zone named when there is one. */
export type ActivityRecord = { at: string; action: string; fields: readonly string[]; after: Record<string, unknown>; subject: string | null };
/** A top seller's stock history at the main location: `available` after each movement, oldest first, demo orders removed. */
export type StockHistory = { productId: string; name: string; moves: { at: string; available: number }[] };

export type PartKey = "orders" | "average" | "visits" | "conversion";
/** A part's change as a fraction (0.2 = +20%) and its share of the movement (0–1). */
export type Part = { key: PartKey; change: number; share: number };
export type Split = { key: "sales" | "website"; change: number; parts: Part[] };
export type Mover = { id: string; name: string; slug?: string; now: number; before: number; direction: "up" | "down"; sales: { now: number; before: number } | null };
export type MoverList = { state: "moved" | "steady" | "tooFew" | "noBase"; items: Mover[] };
export type SameTimeKey =
  | "holiday" | "published" | "price" | "shown" | "hidden" | "zoneFee" | "announcement" | "promo"
  | "stockOutOne" | "stockOutMany" | "stockOutTotalOne" | "stockOutTotalMany";
export type SameTime = { day: ShopDate | null; key: SameTimeKey; values: Record<string, string | number> };
export type WeekChanges = {
  /** The week compared with, or null when there is none. */
  against: ShopDate | null;
  splits: Split[];
  products: MoverList;
  categories: MoverList;
  sameTime: SameTime[];
  /** False when the Activity Log is not this role's to see. */
  activity: boolean;
};

export const MOVER_LIMIT = 5;
const PRICE_FIELDS = ["price_tzs", "offer_price_tzs"];
const ANNOUNCEMENT_FIELDS = ["announcement_en", "announcement_sw"];
const PROMO_FIELDS = ["promo_banner_en", "promo_banner_sw", "promo_banner_visible"];

const covered = (row: ProgressRow | undefined, family: "web" | "trading") => row?.coverage[family].state === "covered";
const ratio = (a: number, b: number) => a / b - 1;

/** Each part's share of the movement: its size on a log scale over the sum of all parts' sizes. */
function shares(changes: number[]): number[] {
  const sizes = changes.map(c => Math.abs(Math.log1p(c)));
  const total = sizes.reduce((a, b) => a + b, 0);
  return sizes.map(s => total > 0 ? s / total : 0);
}
function split(key: Split["key"], change: number, parts: [PartKey, number][]): Split {
  const share = shares(parts.map(([, c]) => c));
  return { key, change, parts: parts.map(([k, c], i) => ({ key: k, change: c, share: share[i] })) };
}

/** Product sales = completed orders × average order. Needs S1's money rule (≥ 10 completed orders each week). */
export function salesSplit(now: ProgressRow, before: ProgressRow): Split | null {
  const a = now.money?.productSales.sample, b = before.money?.productSales.sample;
  if (!covered(now, "trading") || !covered(before, "trading") || a?.kind !== "moneyTotal" || b?.kind !== "moneyTotal") return null;
  const check = compareSamples(a, b);
  if (!check.ok || b.tzs <= 0 || a.n === 0 || b.n === 0) return null;
  return split("sales", ratio(a.tzs, b.tzs), [["orders", ratio(a.n, b.n)], ["average", ratio(a.tzs / a.n, b.tzs / b.n)]]);
}

/** Visits that ended in an order = visits × conversion. Needs S1's rate rule for conversion. */
export function websiteSplit(now: ProgressRow, before: ProgressRow): Split | null {
  const a = now.conversion.sample, b = before.conversion.sample;
  if (!covered(now, "web") || !covered(before, "web") || a?.kind !== "rate" || b?.kind !== "rate") return null;
  const check = compareSamples(a, b);
  if (!check.ok || b.hits === 0 || a.hits === 0) return null;
  return split("website", ratio(a.hits, b.hits),
    [["visits", ratio(a.total, b.total)], ["conversion", ratio(a.hits / a.total, b.hits / b.total)]]);
}

type Tally = { name: string; slug?: string; now: number; before: number; salesNow: number; salesBefore: number; money: boolean };

/** Units sold this week against the week before; listed only when S1's count rule says the change is real. */
function movers(tallies: Map<string, Tally>, finance: boolean): MoverList {
  let judged = 0;
  const items: Mover[] = [];
  for (const [id, t] of tallies) {
    const check = compareSamples({ kind: "count", value: t.now } as Sample, { kind: "count", value: t.before } as Sample);
    if (!check.ok) continue;
    judged++;
    if (!check.real) continue;
    items.push({
      id, name: t.name, ...(t.slug !== undefined ? { slug: t.slug } : {}), now: t.now, before: t.before,
      direction: t.now > t.before ? "up" : "down",
      sales: finance && t.money ? { now: t.salesNow, before: t.salesBefore } : null,
    });
  }
  items.sort((x, y) => Math.abs(y.now - y.before) - Math.abs(x.now - x.before) || x.name.localeCompare(y.name));
  return { state: judged === 0 ? "tooFew" : items.length ? "moved" : "steady", items: items.slice(0, MOVER_LIMIT) };
}

function tally(lines: readonly SaleLine[], start: number, end: number, key: (l: SaleLine) => { id: string; name: string; slug?: string }) {
  const out = new Map<string, Tally>();
  const latest = new Map<string, number>();
  for (const line of lines) {
    const at = Date.parse(line.completedAt);
    const week = at >= start && at < end ? "now" : at >= start - 7 * DAY_MS && at < start ? "before" : null;
    if (!week) continue;
    const { id, name, slug } = key(line);
    const t = out.get(id) ?? { name, slug, now: 0, before: 0, salesNow: 0, salesBefore: 0, money: true };
    // The most recent sale names the product, as the dashboard does.
    if (at >= (latest.get(id) ?? -Infinity)) { t.name = name; latest.set(id, at); }
    t[week] += line.quantity;
    if (line.sales === null) t.money = false;
    else if (week === "now") t.salesNow += line.sales; else t.salesBefore += line.sales;
    out.set(id, t);
  }
  return out;
}

/**
 * Days (Dar es Salaam) on which a product had nothing available, counted exactly
 * as S2 counts its scorecard row: an interval runs from one movement to the next
 * (or to `now`); a day counts if an interval at or below zero overlaps it inside
 * [from, to).
 */
export function stockOutDays(moves: readonly { at: string; available: number }[], week: ShopDate, from: number, to: number, now: number): number {
  const intervals = moves.map((m, i) => ({
    at: Date.parse(m.at), until: i + 1 < moves.length ? Date.parse(moves[i + 1].at) : now, available: m.available,
  })).filter(m => m.available <= 0 && m.until > m.at && m.at < to && m.until > from);
  let days = 0;
  for (let n = 0; n < 7; n++) {
    const dayStart = midnight(week) + n * DAY_MS, dayEnd = dayStart + DAY_MS;
    if (intervals.some(m => Math.max(m.at, from) < dayEnd && Math.min(m.until, to) > dayStart)) days++;
  }
  return days;
}

function activityItems(records: readonly ActivityRecord[], start: number, end: number): SameTime[] {
  const items: SameTime[] = [];
  const day = (at: string) => new Date(Date.parse(at) + 3 * 3_600_000).toISOString().slice(0, 10);
  const has = (r: ActivityRecord, fields: string[]) => fields.some(f => r.fields.includes(f));
  for (const r of records) {
    const at = Date.parse(r.at);
    if (at < start || at >= end) continue;
    const subject = r.subject ?? "";
    const add = (key: SameTimeKey, values: Record<string, string> = {}) => items.push({ day: day(r.at), key, values });
    if (r.action === "website.publish") add("published");
    else if (r.action === "product.updated" && subject) {
      if (has(r, PRICE_FIELDS)) add("price", { product: subject });
      if (r.fields.includes("storefront_visible") && typeof r.after.storefront_visible === "boolean") {
        add(r.after.storefront_visible ? "shown" : "hidden", { product: subject });
      }
    } else if (r.action === "delivery_zone.updated" && subject && r.fields.includes("fee_tzs")) add("zoneFee", { zone: subject });
    // A publish already reads "website changes published"; only direct saves name the announcement or promotion.
    else if (r.action === "settings.updated") {
      if (has(r, ANNOUNCEMENT_FIELDS)) add("announcement");
      if (has(r, PROMO_FIELDS)) add("promo");
    }
  }
  // One line per thing per day: ten saves of the same price read as one change.
  const seen = new Set<string>();
  return items.filter(i => {
    const id = `${i.day}|${i.key}|${Object.values(i.values).join("|")}`;
    return !seen.has(id) && seen.add(id);
  });
}

export type ChangesInput = {
  rows: readonly ProgressRow[];
  /** The selected week, as it appears in `rows`. */
  start: ShopDate;
  lines: readonly SaleLine[];
  categories: readonly Category[];
  /** null: the Activity Log is not this role's to see. */
  activity: readonly ActivityRecord[] | null;
  /** null: stock history could not be read; fall back to S2's total. */
  stock: readonly StockHistory[] | null;
  finance: boolean;
};

export function buildChanges(input: ChangesInput): WeekChanges {
  const { rows, start, lines, categories, finance } = input;
  const index = rows.findIndex(r => r.start === start);
  if (index < 0) throw new Error("selected week not loaded");
  const now = rows[index], before = index > 0 ? rows[index - 1] : undefined;
  const lo = midnight(now.start), hi = midnight(now.end);

  const splits = before ? [finance ? salesSplit(now, before) : null, websiteSplit(now, before)].filter((s): s is Split => s !== null) : [];

  const comparable = covered(now, "trading") && covered(before, "trading");
  const byCategory = new Map(categories.map(c => [c.id, c]));
  const products: MoverList = comparable
    ? movers(tally(lines, lo, hi, l => ({ id: l.productId ?? "sku:" + l.name, name: l.name })), finance)
    : { state: "noBase", items: [] };
  const groups: MoverList = comparable
    ? movers(tally(lines, lo, hi, l => {
      const c = l.categoryId ? byCategory.get(l.categoryId) : undefined;
      return c ? { id: c.id, name: c.name, slug: c.slug } : { id: "", name: "", slug: "" };
    }), finance)
    : { state: "noBase", items: [] };

  const sameTime: SameTime[] = holidaysIn(now.start, now.end).map(h => ({ day: h.date, key: "holiday" as const, values: { holiday: h.id } }));
  if (input.activity) sameTime.push(...activityItems(input.activity, lo, hi));

  // Stock-outs of the top 20 sellers, only while trading. Named per product when
  // the per-product days add up to S2's scorecard total; otherwise S2's total alone.
  const trading = now.coverage.trading.state === "covered" || now.coverage.trading.state === "partial";
  const total = now.stockOutDays.sample?.kind === "count" ? now.stockOutDays.sample.value : 0;
  if (trading && total > 0) {
    const asOf = toInstant(now.settings.now);
    const from = Math.max(lo, now.settings.tradingSince ? toInstant(now.settings.tradingSince) : lo), to = Math.min(hi, asOf);
    const named = (input.stock ?? []).map(s => ({ name: s.name, days: stockOutDays(s.moves, now.start, from, to, asOf) }))
      .filter(s => s.days > 0).sort((a, b) => b.days - a.days || a.name.localeCompare(b.name));
    if (input.stock && named.reduce((n, s) => n + s.days, 0) === total) {
      sameTime.push(...named.map(s => ({ day: null, key: s.days === 1 ? "stockOutOne" as const : "stockOutMany" as const, values: { product: s.name, count: s.days } })));
    } else {
      sameTime.push({ day: null, key: total === 1 ? "stockOutTotalOne" : "stockOutTotalMany", values: { count: total } });
    }
  }
  sameTime.sort((a, b) => (a.day ?? "9999").localeCompare(b.day ?? "9999"));

  return {
    against: before ? before.start : null, splits, products, categories: groups, sameTime,
    activity: input.activity !== null,
  };
}
