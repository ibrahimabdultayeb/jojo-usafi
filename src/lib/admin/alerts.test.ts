import { describe, expect, it } from "vitest";
import { overviewAlerts } from "./alerts";
import { dismissalKey, dismissedToday, withTopAlert } from "./alert-state";
import type { BriefingLine } from "./briefing";

const now = new Date("2026-12-20T21:30:00Z"); // Monday in Tanzania
const row = (kind: string, subject: string, figures: object) =>
  ({ kind, subject, figures, severity: "urgent", since: now.toISOString() });
const rows = [
  row("out_of_stock", "A/B", { name: "Lime", count: 12 }),
  row("running_out", "B", { name: "Blue", days: 2.4 }),
  row("waiting", "confirmation", { count: 3 }),
  row("issue", "JU-234567", { count: 1, message: "private" }),
  row("zone", "Zone & Co", { count: 2 }),
  row("conversion", "conversion", { rate: 0.02, typical: 0.1 }),
  row("search", "sabuni", { count: 7 }),
  row("tracking", "tracking", { total: 6, missing: 2, gap: "2026-12-18" }),
];

describe.each(["en", "sw"] as const)("Overview alerts in %s", locale => {
  const sw = locale === "sw";
  const owner = overviewAlerts(rows, "owner", locale, now);
  it("renders the eight rules, localized counts, dates and safe links", () => {
    expect(owner).toHaveLength(8);
    const [out, low, waiting, issue, zone, conversion, search, missing] = owner;
    for (const alert of owner) {
      expect(alert.text + alert.action).not.toMatch(/\{|undefined|private/);
      expect(alert.href?.includes("lang=sw")).toBe(sw);
    }
    expect(out.text).toContain(sw ? "imetazamwa mara 12" : "12 views");
    expect(out.href).toContain("/admin/products/A%2FB?receive=1");
    expect(low.text).toContain(sw ? "siku 2" : "2 days");
    expect(waiting.text).toContain(sw ? "Maagizo 3" : "3 orders");
    expect(waiting.href).toContain("stage=new%2Cawaiting_confirmation");
    expect(issue.text).toContain("JU-234567");
    expect(issue.href).toContain("/admin/order-issues");
    expect(zone.href).toContain("zone=Zone+%26+Co");
    expect(conversion.text).toMatch(/2%.*10%/);
    expect(conversion.href).toMatch(/from=2026-12-14&to=2026-12-20.*#funnel$/);
    expect(search.text).toMatch(/sabuni.*7/);
    expect(search.href).toMatch(/#searches$/);
    expect(missing.text).toMatch(/2.*6/);
    expect(missing.href).toMatch(/from=2026-12-14&to=2026-12-20.*#coverage$/);
  });

  it("covers singular counts, sub-day stock and possible tracking gaps", () => {
    const [one, low, day, gap] = overviewAlerts([
      row("waiting", "confirmation", { count: 1 }),
      row("running_out", "A", { name: "A", days: 0.9 }),
      row("running_out", "B", { name: "B", days: 1.1 }),
      row("tracking", "tracking", { gap: "2026-12-18" }),
    ], "manager", locale, now);
    expect(one.text).toContain(sw ? "Agizo 1" : "1 order has");
    expect(low.text).toContain(sw ? "siku moja" : "less than a day");
    expect(day.text).toContain(sw ? "siku 1" : "1 day of stock");
    expect(day.href).toContain("/admin/products/B");
    expect(gap.text).toContain(sw ? "18 Desemba" : "18 December");
    expect(gap.href).toMatch(/from=2026-12-18&to=2026-12-18.*#coverage$/);
  });

  it("keeps order staff alerts actionable without sending forbidden actions or raw figures", () => {
    const staff = overviewAlerts(rows.map(r => ({ ...r, figures: { ...r.figures, price_tzs: 45678 } })),
      "order_staff", locale, now);
    expect(staff.map(a => a.id)).toEqual(owner.map(a => a.id));
    expect(staff.slice(0, 2).every(a => a.href === null)).toBe(true);
    expect(staff.slice(2)).toEqual(owner.slice(2));
    expect(JSON.stringify(staff)).not.toMatch(/45678|tzs|receive|products|private/i);
    expect(withTopAlert([], staff[0])[0].href).toBe("#overview-alerts");
  });

  it("inserts only the top visible alert, respects five slots and avoids duplicate topics", () => {
    const line = (topic: BriefingLine["topic"]): BriefingLine => ({ topic, href: "/", text: topic });
    const base = [line("waiting"), line("progress"), { ...line("stock"), sku: "A/B" }, line("failed"), line("deliveries")];
    const topics = (i: number) => withTopAlert(base, owner[i]).map(l => l.topic);
    expect(topics(3)).toEqual(["waiting", "progress", "stock", "alert", "deliveries"]);
    expect(topics(2)).toEqual(["alert", "progress", "stock", "failed", "deliveries"]);
    expect(topics(0)).toEqual(["waiting", "progress", "alert", "failed", "deliveries"]);
    expect(withTopAlert([line("quiet")], owner[0])[0].text).toBe(owner[0].text);
    expect(withTopAlert([line("quiet")], null)).toEqual([]);
    expect(withTopAlert([line("quiet")], undefined)).toEqual([line("quiet")]);
  });
});

it("keeps failed and empty reads distinct", () => {
  expect(overviewAlerts([], "owner", "sw", now)).toEqual([]);
  for (const malformed of [null, [row("tracking", "tracking", {})], [row("waiting", "confirmation", {})]]) {
    expect(() => overviewAlerts(malformed, "owner", "sw", now)).toThrow();
  }
});

it("scopes stable dismissals to one staff member and one Tanzania date", () => {
  expect(dismissalKey("owner")).not.toBe(dismissalKey("staff"));
  const raw = JSON.stringify({ day: "2026-12-21", ids: ["waiting:confirmation", 1] });
  expect(dismissedToday(raw, "2026-12-21")).toEqual(["waiting:confirmation"]);
  expect(dismissedToday(raw, "2026-12-22")).toEqual([]);
  expect(dismissedToday("bad", "2026-12-21")).toEqual([]);
});
