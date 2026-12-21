import { z } from "zod";
import { fill, getDictionary, type Locale } from "@/lib/i18n";
import type { Forecast } from "./stock-forecast";
import { stockLine } from "./briefing";
import { reorderHref } from "./forecast-display";
import { adminHref } from "./dashboard-range";
import { journeyPath, rate } from "./journey";
import { can, type Role } from "./permissions";
import { addDays, shopDateOf, weekStart } from "./progress/calendar";

const count = z.number().int().positive();
const label = z.string().trim().min(1);
const fraction = z.number().min(0).max(1);
const row = z.object({
  severity: z.enum(["urgent", "warning"]), subject: label, since: z.iso.datetime({ offset: true }),
});
const counted = z.object({ count });
const alert = z.discriminatedUnion("kind", [
  row.extend({ kind: z.literal("out_of_stock"), figures: counted.extend({ name: label }) }),
  row.extend({ kind: z.literal("running_out"), figures: z.object({ name: label, days: z.number().positive() }) }),
  row.extend({ kind: z.literal("waiting"), figures: counted }),
  row.extend({ kind: z.literal("conversion"), figures: z.object({ rate: fraction, typical: fraction }) }),
  row.extend({ kind: z.literal("zone"), figures: counted }),
  row.extend({ kind: z.literal("issue"), figures: counted }),
  row.extend({ kind: z.literal("search"), figures: counted }),
  row.extend({ kind: z.literal("tracking"), figures: z.union([
    z.object({ missing: count, total: count }), z.object({ gap: z.iso.date() }),
  ]) }),
]);

type AlertRow = z.infer<typeof alert>;
export type OverviewAlert = Pick<AlertRow, "severity" | "kind"> & {
  id: string; text: string; href: string | null; action: string;
};

// Project only the localized, staff-safe fields. An invalid response fails
// the read instead of turning a missing figure into a zero or an all-clear.
export function overviewAlerts(data: unknown, role: Role, locale: Locale, now: Date,
  forecast: Pick<Forecast, "today" | "rows"> | null = null): OverviewAlert[] {
  const dict = getDictionary(locale);
  const t = dict.adminOverview.alerts;
  const bySku = new Map(forecast?.rows.map(row => [row.sku, row]));
  const today = shopDateOf(now);
  const monday = weekStart(today);
  const manage = can(role, "products.editStock");
  const journey = (part: string, from: string, to: string) =>
    adminHref(journeyPath, locale, { from, to }) + "#" + part;
  const number = (n: number) => n.toLocaleString("en-TZ");

  return z.array(alert).parse(data).map(({ kind, severity, subject, figures }) => {
    const item = (text: string, action: string, href: string | null): OverviewAlert =>
      ({ id: kind + ":" + subject, kind, severity, text, action, href });
    const product = "/admin/products/" + encodeURIComponent(subject);
    switch (kind) {
      case "out_of_stock":
        return item(fill(t.out, { name: figures.name, count: number(figures.count) }), manage ? t.receive : t.notify,
          manage ? adminHref(product, locale, { receive: "1" }) + "#receive-stock" : null);
      case "running_out": {
        // S5 decides which alerts fire. S7 owns forecasts wherever they are shown,
        // including when this alert takes the stock slot in the morning briefing.
        const r = bySku.get(subject);
        const text = forecast && r?.pace !== null && r?.runOut
          ? stockLine(r, forecast.today, role, locale).text
          : fill(t.checkStock, { name: figures.name });
        return item(text, dict.admin.more.items.reorder.label, reorderHref(locale));
      }
      case "waiting":
        return item(fill(figures.count === 1 ? t.waitingOne : t.waiting, { count: number(figures.count) }),
          t.orders, adminHref("/admin/orders", locale, { stage: "new,awaiting_confirmation" }));
      case "conversion":
        return item(fill(t.conversion, { rate: rate(figures.rate), typical: rate(figures.typical) }), t.funnel,
          journey("funnel", addDays(today, -7), addDays(today, -1)));
      case "zone":
        return item(fill(t.zone, { count: number(figures.count), zone: subject }), t.orders,
          adminHref("/admin/orders", locale, { zone: subject }));
      case "issue":
        return item(fill(t.issue, { order: subject }), t.issues, adminHref("/admin/order-issues", locale));
      case "search":
        return item(fill(t.search, { count: number(figures.count), term: subject }), t.searches,
          journey("searches", addDays(today, -7), today));
      case "tracking": {
        // When both checks fire, lead with confirmed missing events.
        if ("missing" in figures) return item(fill(t.missing, figures), t.coverage,
          journey("coverage", addDays(monday, -7), addDays(monday, -1)));
        const date = new Date(figures.gap).toLocaleDateString(locale === "sw" ? "sw-TZ" : "en-GB",
          { timeZone: "UTC", day: "numeric", month: "long" });
        return item(fill(t.gap, { date }), t.coverage, journey("coverage", figures.gap, figures.gap));
      }
    }
  });
}
