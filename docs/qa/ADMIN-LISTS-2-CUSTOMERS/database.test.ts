// ADMIN-LISTS 2c database tests. Private AL2C stack and synthetic fixture only.
// Expected results come from the raw tables plus the OLD screen's own code paths
// (RecordList's `matches`, sentenceFor/actorFor, actionLabel/subjectLabel, S8's report).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { writeFileSync } from "node:fs";
import type { SupabaseClient } from "@supabase/supabase-js";
import { anon, login, sql } from "./local.mjs";
import { matches, pageSize, type State } from "@/components/admin/toolbar/model";
import { activityLabels } from "@/lib/admin/activity-page";
import { actionLabel, auditChanges, subjectLabel } from "@/lib/admin/audit-activity";
import { parseRhythm, reminderHref, rhythmLane, type RegularCustomer } from "@/lib/admin/customer-rhythm-model";
import { actorFor, sentenceFor, type EventRow } from "@/lib/admin/orders";
import { fill, getDictionary, type Locale } from "@/lib/i18n";
import type { Json } from "@/lib/supabase/database.types";

type Client = SupabaseClient;
type Row = Record<string, unknown> & { id?: string; key?: string };
type Page = { total: number; page: number; rows: Row[]; columns: Record<string, { total: number; rows: Row[] }> } & Record<string, unknown>;
const results: Record<string, unknown> = {};
let owner: Client, manager: Client, staff: Client, nobody: Client;

const json = <T,>(query: string) => JSON.parse(sql(query) || "null") as T;
const state = (q: string, selected: Record<string, string[]> = {}): State =>
  ({ q, selected, sort: "", page: 1, per: pageSize, view: "list" });
async function call(client: Client, name: string, args: Record<string, unknown>): Promise<Page> {
  const { data, error } = await client.rpc(name, args);
  if (error) throw Object.assign(Error(name + ": " + error.message), { code: error.code });
  return data as Page;
}
async function code(client: Client, name: string, args: Record<string, unknown>) {
  const { data, error } = await client.rpc(name, args);
  expect(data).toBeNull();
  return error?.code;
}
/** Every List page at 100, checking totals, sizes and page numbers on the way. */
async function everything(client: Client, name: string, args: Record<string, unknown>) {
  const first = await call(client, name, { ...args, p_per: 100, p_page: 1 });
  const rows = [...first.rows];
  for (let n = 2; n <= Math.ceil(first.total / 100); n++) {
    const next = await call(client, name, { ...args, p_per: 100, p_page: n });
    expect(next.page).toBe(n);
    expect(next.total).toBe(first.total);
    rows.push(...next.rows);
  }
  expect(rows.length).toBe(first.total);
  return { total: first.total, rows };
}
/** Every page of one Board column, the way "Show more" asks for it. */
async function column(client: Client, name: string, args: Record<string, unknown>, lane: string, per = 10) {
  const first = await call(client, name, { ...args, p_view: "board", p_per: per });
  const rows = [...first.columns[lane].rows];
  for (let n = 2; n <= Math.ceil(first.columns[lane].total / per); n++) {
    const next = await call(client, name, { ...args, p_view: "board", p_per: per, p_page: n, p_column: lane });
    expect(Object.keys(next.columns)).toEqual([lane]);
    expect(next.page).toBe(n);
    rows.push(...next.columns[lane].rows);
  }
  expect(rows.length).toBe(first.columns[lane].total);
  return { first, rows };
}
const micros = (at: string) => {
  const [whole, fraction = ""] = at.replace(/(\+|-)\d\d:\d\d$|Z$/, "").split(".");
  return BigInt(Date.parse(whole + "Z")) * 1000n + BigInt((fraction + "000000").slice(0, 6)) % 1000n;
};

beforeAll(async () => {
  for (const role of ["owner", "manager", "order_staff", "nonstaff"] as const) await login(role);
  [owner, manager, staff, nobody] = await Promise.all(["owner", "manager", "order_staff", "nonstaff"]
    .map(async role => (await login(role as "owner")).client));
});
afterAll(() => {
  writeFileSync(new URL("database.json", import.meta.url), JSON.stringify(results, null, 2) + "\n");
});

describe("Customers: jojo_customer_page", () => {
  type Raw = { id: string; name: string; phone: string; e164: string; last: string | null; orders: number; spend: number; paid: number };
  const raw = () => json<Raw[]>(`select json_agg(json_build_object('id',c.id,'name',c.full_name,
      'phone',coalesce(c.phone_display,c.phone_e164),'e164',c.phone_e164,'last',c.last_ordered_at,
      'orders',coalesce(k.n,0),'spend',coalesce(k.s,0),'paid',coalesce(p.n,0))
      order by c.last_ordered_at desc nulls last, c.id)
    from customers c
    left join (select customer_id, count(*) n, sum(total_tzs) filter (where state='completed') s from orders group by 1) k on k.customer_id=c.id
    left join (select customer_phone_e164 phone, count(*) n from orders where state='completed' and payment_status='paid'
      and channel<>'demo' and completed_at<now() group by 1) p on p.phone=c.phone_e164`);
  // The old RecordList comparator, verbatim, over the old loader's order.
  const oldSort = (rows: Raw[], sort: string) => [...rows].sort((a, b) => {
    if (sort === "name") return (a.name + " " + a.phone).localeCompare(b.name + " " + b.phone);
    if (sort === "most") return b.orders - a.orders;
    if (!a.last || !b.last) return Number(!!b.last) - Number(!!a.last);
    return (sort === "oldest" ? 1 : -1) * (Date.parse(a.last) - Date.parse(b.last));
  });
  const group = (r: Raw) => r.orders > 1 ? "repeat" : r.orders === 1 ? "first" : "none";

  it("pages every customer for each role in the old screen's order for every sort", async () => {
    const all = raw();
    expect(all.length).toBe(248);
    for (const [role, client] of [["owner", owner], ["order_staff", staff]] as const) {
      for (const sort of ["newest", "oldest", "name", "most"]) {
        const { rows } = await everything(client, "jojo_customer_page", { p_sort: sort });
        expect(rows.map(r => r.id), role + " " + sort).toEqual(oldSort(all, sort).map(r => r.id));
      }
      const pages = [];
      for (let n = 1; n <= 10; n++) {
        const page = await call(client, "jojo_customer_page", { p_page: n });
        expect(page.rows.length).toBe(n === 10 ? 23 : 25);
        pages.push(...page.rows.map(r => r.id));
      }
      expect(new Set(pages).size).toBe(248);
      expect((await call(client, "jojo_customer_page", { p_page: 999 })).page).toBe(10);
    }
    results.customersList = { customers: 248, sorts: ["newest", "oldest", "name", "most"], pagesAt25: 10, lastPage: 23,
      matchesOldOrder: "owner and order staff", clamp: "page 999 -> 10" };
  });

  it("searches and filters ALL customers exactly like the old screen did", async () => {
    const all = raw();
    const queries = ["amina", "  NEEMA qa ", "QA 01", "0710 000 12", "+25571000002", "071000", "demo ·", "zzz", "%", "_", ""];
    const checked: Record<string, number> = {};
    for (const q of queries) for (const filter of [[], ["none"], ["first"], ["repeat"], ["first", "repeat"]]) {
      const expected = all.filter(r => matches(state(q, { filter }), r.name + " " + r.phone, { filter: group(r) }));
      const { rows, total } = await everything(staff, "jojo_customer_page", { p_q: q, p_groups: filter });
      expect(new Set(rows.map(r => r.id)), JSON.stringify([q, filter])).toEqual(new Set(expected.map(r => r.id)));
      checked[JSON.stringify([q, filter])] = total;
    }
    expect(checked[JSON.stringify(["", ["none"]])]).toBe(30);
    expect(checked[JSON.stringify(["", ["first"]])]).toBe(83);
    expect(checked[JSON.stringify(["", ["repeat"]])]).toBe(135);
    expect(checked[JSON.stringify(["zzz", []])]).toBe(0);
    results.customersSearch = { combinations: Object.keys(checked).length, totals: checked };
  });

  it("returns money only to Owner and Manager and keeps the Board from order staff", async () => {
    const all = new Map(raw().map(r => [r.id, r]));
    for (const client of [owner, manager]) {
      const { rows } = await everything(client, "jojo_customer_page", {});
      for (const r of rows) expect(r.spendTzs).toBe(all.get(r.id as string)!.spend);
    }
    const { rows } = await everything(staff, "jojo_customer_page", {});
    expect(JSON.stringify(rows)).not.toContain("spend");
    for (const r of rows) expect(Object.keys(r).sort()).toEqual(["demo", "id", "lastOrder", "name", "orders", "phone"]);
    expect(await code(staff, "jojo_customer_page", { p_view: "board" })).toBe("42501");
    expect(await code(staff, "jojo_customer_page", { p_view: "board", p_column: "due", p_page: 2 })).toBe("42501");
    expect(await code(nobody, "jojo_customer_page", {})).toBe("42501");
    expect(await code(anon(), "jojo_customer_page", {})).toBe("42501");
    expect(await code(owner, "jojo_customer_page", { p_per: 30 })).toBe("22023");
    expect(await code(owner, "jojo_customer_page", { p_sort: "spend" })).toBe("22023");
    expect(await code(owner, "jojo_customer_page", { p_column: "due" })).toBe("22023");
    results.customersPermissions = { ownerManagerSpend: "matches completed totals", orderStaffKeys: ["demo", "id", "lastOrder", "name", "orders", "phone"],
      orderStaffBoard: "42501", nonstaff: "42501", anonymous: "42501", invalidSizeSortColumn: "22023" };
  });

  it("puts each customer in the Board column S8's rhythm implies, with per-column Show more", async () => {
    const all = raw();
    const rhythm = parseRhythm((await owner.rpc("jojo_customer_rhythm")).data);
    const regular = new Map(rhythm.customers.map(c => [c.phone, c]));
    const lane = (r: Raw) => {
      const c = regular.get(r.e164);
      if (c && (c.status === "due" || c.status === "overdue")) {
        const point = (Date.parse(c.dueDate!) - Date.parse(c.lastOrder)) / 86400000;
        return c.daysSince >= 2 * point ? "quiet" : "due";
      }
      return c ? "returning" : r.paid === 1 ? "new" : null;
    };
    const expected: Record<string, string[]> = { new: [], returning: [], due: [], quiet: [] };
    for (const r of oldSort(all, "newest")) { const l = lane(r); if (l) expected[l].push(r.id); }
    expect(Object.fromEntries(Object.entries(expected).map(([k, v]) => [k, v.length])))
      .toEqual({ new: 50, returning: 53, due: 50, quiet: 32 });
    const totals: Record<string, number> = {};
    for (const id of Object.keys(expected)) {
      const { first, rows } = await column(manager, "jojo_customer_page", {}, id);
      expect(first.rows).toEqual([]);
      expect(first.total).toBe(185);
      expect(first.outside).toBe(63);
      expect(rows.map(r => r.id), id).toEqual(expected[id]);
      for (const r of rows) {
        const person = all.find(x => x.id === r.id)!;
        const c = regular.get(person.e164);
        expect(r.status ?? null).toBe(c?.status ?? null);
        expect(typeof r.spendTzs).toBe("number");
        // Cards show S8's basis: paid, completed orders and the day of the last one.
        expect(r.paidOrders).toBe(person.paid);
        if (c) {
          expect(r.paidOrders).toBe(c.orders);
          expect(new Date(r.paidLast as string).toLocaleDateString("en-CA", { timeZone: "Africa/Dar_es_Salaam" })).toBe(c.lastOrder);
        }
      }
      totals[id] = rows.length;
    }
    const search = await call(owner, "jojo_customer_page", { p_view: "board", p_q: "amina" });
    expect(search.total + (search.outside as number)).toBe(all.filter(r => r.name.startsWith("Amina")).length);
    results.customersBoard = { columns: totals, onBoard: 185, outside: 63, showMore: "every page of every column at 10 matched",
      definitions: "new = 1 paid completed; returning = S8 later/unknown; due = S8 due/overdue; quiet = days since >= 2 x S8 due point" };
  });
});

describe("Regular customers: jojo_customer_rhythm_page", () => {
  const report = async () => parseRhythm((await owner.rpc("jojo_customer_rhythm")).data).customers;
  const strip = (r: Row) => { const { lane, ...rest } = r; void lane; return rest; };

  it("pages S8's report unchanged, in S8's order, for Owner and Manager", async () => {
    const expected = await report();
    expect(expected.length).toBe(135);
    for (const client of [owner, manager]) {
      const { rows } = await everything(client, "jojo_customer_rhythm_page", {});
      expect(rows.map(strip)).toEqual(expected);
      const first = await call(client, "jojo_customer_rhythm_page", {});
      for (const key of ["today", "orders", "returningOrders", "returningShare", "categories", "weeks"]) expect(first).toHaveProperty(key);
      expect(first).not.toHaveProperty("customers");
      expect(first.rows.length).toBe(25);
    }
    const sorted = (key: (r: RegularCustomer) => string | number, desc = false) => [...expected]
      .sort((a, b) => (key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0) * (desc ? -1 : 1)).map(r => r.phone);
    for (const [sort, order] of [["name", sorted(r => r.name.toLowerCase())], ["most", sorted(r => r.orders, true)],
      ["recent", sorted(r => r.lastOrder, true)]] as const) {
      expect((await everything(owner, "jojo_customer_rhythm_page", { p_sort: sort })).rows.map(r => r.phone), sort).toEqual(order);
    }
    results.rhythmList = { regulars: 135, identicalToS8: "owner and manager, all fields", sorts: ["due", "name", "most", "recent"] };
  });

  it("splits Due now, Due soon and Later by S8's own timing, with per-column Show more", async () => {
    const expected = await report();
    const lanes: Record<string, string[]> = { now: [], soon: [], later: [] };
    for (const r of expected) lanes[rhythmLane(r)].push(r.phone);
    expect(Object.fromEntries(Object.entries(lanes).map(([k, v]) => [k, v.length]))).toEqual({ now: 82, soon: 10, later: 43 });
    const first = await call(owner, "jojo_customer_rhythm_page", {});
    expect(first.counts).toEqual({ now: 82, soon: 10, later: 43 });
    for (const lane of Object.keys(lanes)) {
      const { rows } = await column(owner, "jojo_customer_rhythm_page", {}, lane);
      expect(rows.map(r => r.phone), lane).toEqual(lanes[lane]);
      expect(rows.every(r => r.lane === lane)).toBe(true);
      const filtered = await everything(owner, "jojo_customer_rhythm_page", { p_lanes: [lane] });
      expect(filtered.rows.map(r => r.phone)).toEqual(lanes[lane]);
    }
    const old = expected.filter(c => c.status === "overdue" || c.status === "due").map(c => c.phone);
    expect((await everything(owner, "jojo_customer_rhythm_page", { p_lanes: ["now"] })).rows.map(r => r.phone)).toEqual(old);
    results.rhythmBoard = { columns: { now: 82, soon: 10, later: 43 }, dueNowEqualsOldDueList: true,
      soon: "S8 later and days since >= usual interval (inside the 25% allowance)" };
  });

  it("searches name and phone across all regular customers", async () => {
    const expected = await report();
    const totals: Record<string, number> = {};
    for (const q of ["halima", "QA 2", "0710 002", "+2557100023", "071000023", "musa qa 1", "zzz", "%"]) {
      const want = expected.filter(c => matches(state(q), c.name + " " + (c.displayPhone ?? "") + " " + c.phone, {})).map(c => c.phone);
      const { rows, total } = await everything(owner, "jojo_customer_rhythm_page", { p_q: q });
      expect(rows.map(r => r.phone), q).toEqual(want);
      totals[q] = total;
    }
    results.rhythmSearch = totals;
  });

  it("keeps WhatsApp consent-gated and refuses everyone but Owner and Manager", async () => {
    const consenting = (await everything(owner, "jojo_customer_rhythm_page", {})).rows as unknown as RegularCustomer[];
    const links = consenting.filter(r => reminderHref(r)).map(r => r.phone);
    expect(links.length).toBeGreaterThan(0);
    expect(links.every(phone => consenting.find(r => r.phone === phone)!.marketingOptIn)).toBe(true);
    const target = links[0];
    sql(`update customers set marketing_opt_in=false where phone_e164='${target}'`);
    try {
      const after = (await everything(owner, "jojo_customer_rhythm_page", { p_q: target })).rows as unknown as RegularCustomer[];
      expect(reminderHref(after[0])).toBeNull();
    } finally {
      sql(`update customers set marketing_opt_in=true where phone_e164='${target}'`);
    }
    for (const client of [staff, nobody, anon()]) expect(await code(client, "jojo_customer_rhythm_page", {})).toBe("42501");
    expect(await code(owner, "jojo_customer_rhythm_page", { p_lanes: ["overdue"] })).toBe("22023");
    results.rhythmConsentAndAccess = { whatsappLinks: links.length, withdrawn: "link removed", orderStaff: "42501", nonstaff: "42501", anonymous: "42501" };
  });
});

describe("Activity Log: jojo_activity_page", () => {
  type Expect = { key: string; source: string; rank: number; at: string; text: string; by: string; changes: unknown };
  function expected(locale: Locale, catalogue: boolean): Expect[] {
    const dict = getDictionary(locale);
    const signed = (n: number) => `${n > 0 ? "+" : ""}${n}`;
    const events = json<(EventRow & { key: string; number: string | null })[]>(`select json_agg(json_build_object('key','order-'||e.id,
      'occurred_at',e.occurred_at,'kind',e.kind,'from_state',e.from_state,'to_state',e.to_state,'summary',e.summary,
      'actor_label',e.actor_label,'actor_type',e.actor_type,'number',o.order_number)) from order_events e left join orders o on o.id=e.order_id`);
    const rows: Expect[] = events.map(e => ({ key: e.key, source: "orders", rank: 1, at: e.occurred_at,
      text: (e.number ? e.number + " — " : "") + sentenceFor(e, locale), by: actorFor(e, locale), changes: null }));
    if (!catalogue) return rows;
    const stock = json<{ key: string; at: string; name: string | null; reason: string | null; kind: string; delta: number; reserved: number; by: string | null }[]>(
      `select json_agg(json_build_object('key','stock-'||m.id,'at',m.occurred_at,'name',p.display_name,'reason',m.reason,'kind',m.kind,
        'delta',m.on_hand_delta,'reserved',m.reserved_delta,'by',m.actor_label)) from inventory_movements m left join products p on p.id=m.product_id`);
    for (const s of stock) rows.push({ key: s.key, source: "inventory", rank: 2, at: s.at, changes: null, by: s.by ?? "Jojo Usafi",
      text: fill(dict.admin.activity.stock, { name: s.name ?? "Product", reason: s.reason ?? s.kind.replaceAll("_", " "),
        delta: signed(s.delta), reserved: signed(s.reserved) }) });
    const audit = json<{ key: string; at: string; action: string; table: string; entityKey: string | null; name: string | null; sku: string | null;
      by: string | null; fields: string[] | null; before: Json; after: Json }[]>(
      `select json_agg(json_build_object('key','audit-'||a.id,'at',a.occurred_at,'action',a.action,'table',a.entity_table,
        'entityKey',a.entity_key,'name',p.display_name,'sku',p.sku,'by',a.actor_label,'fields',a.changed_fields,
        'before',a.before_data,'after',a.after_data))
      from audit_events a left join products p on a.entity_table='products' and p.id=a.entity_id where a.action<>'order.delivery_retry'`);
    for (const a of audit) {
      const key = a.sku ?? a.entityKey;
      const subject = [a.name, subjectLabel(a.table, key, locale)].filter(Boolean).join(" · ");
      rows.push({ key: a.key, source: "audit", rank: 0, at: a.at, by: a.by ?? dict.admin.activity.systemActor,
        text: actionLabel(a.action, locale) + (subject ? " — " + subject : ""), changes: auditChanges(a.fields, a.before, a.after, locale) });
    }
    return rows;
  }
  const args = (locale: Locale, extra: Record<string, unknown> = {}) => ({ p_labels: activityLabels(locale), ...extra });

  it("builds the same sentence and 'recorded by' as the old screen, in English and Kiswahili", async () => {
    const summary: Record<string, unknown> = {};
    for (const locale of ["en", "sw"] as const) for (const [role, client, catalogue] of [["owner", owner, true], ["order_staff", staff, false]] as const) {
      const want = new Map(expected(locale, catalogue).map(e => [e.key, e]));
      const { rows, total } = await everything(client, "jojo_activity_page", args(locale));
      expect(total).toBe(want.size);
      for (const r of rows) {
        const e = want.get(r.key as string)!;
        expect({ text: r.text, by: r.by, source: r.source }, r.key).toEqual({ text: e.text, by: e.by, source: e.source });
        if (e.source === "audit") expect(auditChanges((r.fields as string[]) ?? null, r.before as Json, r.after as Json, locale)).toEqual(e.changes);
      }
      // Newest first: time, then audit/orders/stock as the old merge, then key.
      for (let i = 1; i < rows.length; i++) {
        const [a, b] = [want.get(rows[i - 1].key as string)!, want.get(rows[i].key as string)!];
        const order = micros(a.at) > micros(b.at) || (micros(a.at) === micros(b.at) && (a.rank < b.rank || (a.rank === b.rank && a.key < b.key)));
        expect(order, a.key + " before " + b.key).toBe(true);
      }
      const oldest = await call(client, "jojo_activity_page", args(locale, { p_sort: "oldest", p_per: 10 }));
      expect(micros(want.get(oldest.rows[0].key as string)!.at)).toBe([...want.values()].map(e => micros(e.at)).reduce((a, b) => a < b ? a : b));
      summary[locale + " " + role] = { total, identicalText: rows.length };
    }
    results.activityParity = summary;
  });

  it("searches and filters the whole history with the old matching rules", async () => {
    const totals: Record<string, number> = {};
    for (const locale of ["en", "sw"] as const) {
      const all = expected(locale, true);
      const h = getDictionary(locale).admin.history;
      const queries = ["JU-0000", "asha", h.arrivedCompleted, "gate code", "Mussa", "hand wash", "delivery note 1",
        "price", h.website, "zzz", "%", locale === "sw" ? "bidhaa" : "product updated"];
      for (const q of queries) for (const filter of [[], ["audit"], ["orders", "inventory"]]) {
        const want = all.filter(e => matches(state(q, { filter }), e.text + " " + e.by, { filter: e.source }));
        const { rows, total } = await everything(owner, "jojo_activity_page", args(locale, { p_q: q, p_sources: filter }));
        expect(new Set(rows.map(r => r.key)), JSON.stringify([locale, q, filter])).toEqual(new Set(want.map(e => e.key)));
        totals[JSON.stringify([locale, q, filter])] = total;
      }
      const actors = [...new Set(all.map(e => e.by))];
      const first = await call(owner, "jojo_activity_page", args(locale, { p_per: 10 }));
      expect(new Set(first.actors as string[])).toEqual(new Set(actors));
      for (const actor of actors) {
        const { total } = await everything(owner, "jojo_activity_page", args(locale, { p_actors: [actor] }));
        expect(total, actor).toBe(all.filter(e => e.by === actor).length);
      }
      totals[locale + " actors"] = actors.length;
    }
    results.activitySearch = totals;
  });

  it("keeps stock and audit records from order staff", async () => {
    const { rows } = await everything(staff, "jojo_activity_page", args("en"));
    expect(rows.every(r => r.source === "orders")).toBe(true);
    const actors = (await call(staff, "jojo_activity_page", args("en"))).actors as string[];
    expect(actors).not.toContain("Mussa Store");
    expect(actors).not.toContain("Owner Ibrahim");
    for (const sources of [["audit"], ["inventory"], ["orders", "audit"]]) {
      expect(await code(staff, "jojo_activity_page", args("en", { p_sources: sources }))).toBe("42501");
    }
    expect(await code(nobody, "jojo_activity_page", args("en"))).toBe("42501");
    expect(await code(anon(), "jojo_activity_page", args("en"))).toBe("42501");
    expect(await code(owner, "jojo_activity_page", { p_labels: {} })).toBe("22023");
    expect(await code(owner, "jojo_activity_page", args("en", { p_sort: "name" }))).toBe("22023");
    expect((await call(owner, "jojo_activity_page", args("en", { p_page: 999 }))).page).toBe(58);
    results.activityAccess = { orderStaff: "order events only; stock and audit sources 42501", nonstaff: "42501", anonymous: "42501", clamp: "page 999 -> 58 at 25" };
  });
});
