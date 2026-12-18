import { expect, it } from "vitest";
import { byTime, completedHref, groupSales, preferredTime, sellerForRole, stockWatch } from "./dashboard-operations";
import { parseOverviewRange } from "./dashboard-range";

const item = { product_id: "1", sku: "A", name: "Soap", units: 8, share_pct: 25,
  available: 2, days_of_cover: 6.99, revenue: 400, profit: 50 };

it("places valid delivery times first and keeps untimed orders in queue order", () => {
  const time = (s: string) => preferredTime("Gate 2\nPreferred delivery time: " + s);
  expect([null, time("23:59"), time("00:00"), time("11:07")].map(time => ({ time }))
    .sort(byTime).map(row => row.time)).toEqual(["00:00", "11:07", "23:59", null]);
  for (const bad of ["24:00", "00:60", "9:01", "12:001"]) expect(time(bad)).toBeNull();
  expect(preferredTime("Call before 13:00")).toBeNull();
  expect(preferredTime(null)).toBeNull();
});

it("prioritises selling stock below seven days, then recent sellouts", () => {
  expect(stockWatch([{ ...item, available: 0, days_of_cover: 0 }, { ...item, units: 0 },
    { ...item, product_id: null }, { ...item, days_of_cover: null }, item,
    { ...item, days_of_cover: 7 }, { ...item, days_of_cover: 1.1 }])
    .map(row => row.days_of_cover)).toEqual([1.1, 6.99, 0]);
});

it("removes money from seller details and counts completed orders by zone for order staff", () => {
  expect(sellerForRole(item, true)).toEqual(item);
  const staff = sellerForRole(item, false);
  expect(staff).not.toHaveProperty("profit");
  expect(staff).not.toHaveProperty("revenue");
  const sale = { delivery_zone_name: "A & B", completed_at: "2026-12-14T21:00:00Z",
    subtotal_tzs: 6000, discount_tzs: 500, order_items: [{ sku: "A", quantity: 3 }] };
  const rows = [sale, sale, { ...sale, delivery_zone_name: "C" }];
  expect(groupSales(rows, true)?.zones).toEqual([["A & B", 11000], ["C", 5500]]);
  expect(groupSales(rows, false)?.zones).toEqual([["A & B", 2], ["C", 1]]);
  expect(groupSales(rows, false)?.units.get("A")?.get("2026-12-15")).toBe(9);
  expect(groupSales([{ ...sale, subtotal_tzs: undefined }], true)).toBeNull();
  const url = new URL(completedHref(parseOverviewRange({}), { zone: sale.delivery_zone_name }), "https://example.test");
  expect(url.searchParams.get("zone")).toBe(sale.delivery_zone_name);
});
