import { getDictionary } from "@/lib/i18n";
import React from "react";
import ts from "typescript";
import { readFileSync } from "node:fs";
import { beforeEach, expect, it, vi } from "vitest";
import { parseOverviewRange } from "@/lib/admin/dashboard-range";
import { previousQuery } from "@/lib/admin/dashboard-trend";
import { can } from "@/lib/admin/permissions";
const catalogue = vi.fn();
function load(path: string, extra: Record<string, unknown>) {
  const code = ts.transpileModule(readFileSync(path, "utf8"), {
    compilerOptions: { jsx: ts.JsxEmit.React, module: ts.ModuleKind.CommonJS },
  }).outputText;
  const exports: { default?: (props: { searchParams: Promise<object> }) => Promise<React.ReactElement> } = {};
  const modules: Record<string, unknown> = {
    "@/lib/catalogue/admin": { getAdminCatalogue: catalogue },
    ...extra,
  };
  new Function("require", "exports", "React", code)((id: string) => {
    if (!(id in modules)) throw new Error("Unexpected dependency " + id);
    return modules[id];
  }, exports, React);
  return (params = {}) => exports.default!({ searchParams: Promise.resolve(params) });
}
const costs = vi.fn();
const products = load("src/app/(admin)/admin/products/page.tsx", {
  "@/components/admin/AdminShell": { AdminPage: "section" },
  "@/components/ui/LoadingLink": { default: "a" },
  "@/lib/i18n": { getDictionary },
  "@/lib/admin/cost-data": { costCatalogue: costs },
  "@/lib/admin/authorize": { authorize: async () => ({ ok: true }) },
  "@/components/admin/CatalogueStates": { CatalogueForbidden: "aside" },
  "@/components/admin/products/ProductsBrowser": { ProductsBrowser: "article" },
  "@/lib/admin/locale": { adminLocale: async () => "en" },
});
const traffic = vi.fn();
const summary = vi.fn();
const days = vi.fn();
const completions = vi.fn();
const staff = vi.fn();
const overview = load("src/app/(admin)/admin/page.tsx", {
  "next/navigation": { redirect: () => { throw Error("Sign in"); } },
  "@/lib/admin/analytics": { getAnalyticsOverview: traffic },
  "@/lib/admin/dashboard": {
    getDashboardSummary: summary, getDashboardTimeseries: days, getDashboardCompletions: completions,
  },
  "@/lib/admin/dashboard-range": { parseOverviewRange },
  "@/lib/admin/dashboard-trend": { previousQuery },
  "@/lib/admin/authorize": { currentStaff: staff },
  "@/lib/admin/permissions": { can },
  "@/components/admin/AdminOverview": { AdminOverview: "section" },
  // ADMIN-I18N: the page reads the admin's language; English here, as before.
  "@/lib/admin/locale": { adminLocale: async () => "en", adminCopy: async () => getDictionary("en") },
});
beforeEach(() => {
  vi.resetAllMocks();
  costs.mockResolvedValue(null);
  staff.mockResolvedValue({ role: "owner" });
  summary.mockResolvedValue({ current: { orders: 2 } });
  days.mockResolvedValue([]);
  completions.mockResolvedValue({});
});

it("rejects a suspicious catalogue read and accepts verified empty stock", async () => {
  catalogue.mockRejectedValueOnce(new Error("Could not verify an empty catalogue"));
  await expect(products()).rejects.toThrow("Could not verify an empty catalogue");
  catalogue.mockResolvedValue({ products: [], complete: true });
  expect(await products()).toBeTruthy();
});

it("uses one period across the dashboard and no longer reads the full catalogue", async () => {
  const range = parseOverviewRange({ from: "2020-04-10", to: "2020-04-11" });
  const rows = ["2020-04-09", range.start, range.end, "2020-04-12"].map(day => ({ day }));
  days.mockResolvedValueOnce(rows);
  const { props } = await overview({ from: range.start, to: range.end }) as React.ReactElement<{
    trends: { history: Promise<unknown>; days: Promise<unknown> };
  }>;
  expect(summary).toHaveBeenCalledOnce();
  expect(summary).toHaveBeenCalledWith(range.query);
  expect(traffic).toHaveBeenCalledWith(range.query);
  expect(days).toHaveBeenCalledTimes(2);
  expect(days).toHaveBeenNthCalledWith(1, parseOverviewRange({ from: "2020-03-27", to: "2020-04-25" }).query);
  expect(days).toHaveBeenNthCalledWith(2, previousQuery(range));
  await expect(props.trends.history).resolves.toEqual(rows);
  await expect(props.trends.days).resolves.toEqual(rows.slice(1, 3));
  expect(catalogue).not.toHaveBeenCalled();
});

it("keeps failed charts separate from successful summary data", async () => {
  days.mockResolvedValue(null);
  const { props } = await overview() as React.ReactElement<{
    summary: Promise<unknown>; trends: { days: Promise<unknown> };
  }>;
  await expect(props.summary).resolves.toMatchObject({ current: { orders: 2 } });
  await expect(props.trends.days).resolves.toBeNull();
});

it("does not request average order data for order staff", async () => {
  staff.mockResolvedValue({ role: "order_staff" });
  await overview();
  expect(completions).not.toHaveBeenCalled();
  expect(traffic).toHaveBeenCalledWith(summary.mock.calls[0][0]);
  expect(days).toHaveBeenCalledTimes(2);
  expect(summary).toHaveBeenCalledOnce();
});

it("does not fetch a previous series when comparison is off", async () => {
  const { props } = await overview({ compare: "0" }) as React.ReactElement<{
    now: Date; trends: { previous: null };
  }>;
  expect(days).toHaveBeenCalledOnce();
  expect(days).toHaveBeenCalledWith({
    from: parseOverviewRange({ range: "last-month" }, props.now).query.from,
    to: summary.mock.calls[0][0].to,
  });
  expect(props.trends.previous).toBeNull();
});

it("checks staff access before requesting any dashboard data", async () => {
  staff.mockResolvedValue(null);
  await expect(overview()).rejects.toThrow("Sign in");
  for (const read of [summary, days, completions, traffic]) expect(read).not.toHaveBeenCalled();
});

it("omits cost controls without finance access and never leaks raw costs to the list", async () => {
  catalogue.mockResolvedValue({ products: [], complete: true });
  // ADMIN-UI W3: the page wraps the list in the wide tier; the cost link moved into the list as `showCosts`.
  expect((await products()).props).toMatchObject({ children: { props: { showCosts: false, missingCosts: undefined } } });
  costs.mockResolvedValue([{ sku: "A", current: null }, { sku: "B", current: 61234 }]);
  const listed = (await products()) as React.ReactElement<{ children: React.ReactElement<Record<string, unknown>> }>;
  expect(listed.props).toMatchObject({ children: { props: { showCosts: true, missingCosts: ["A"] } } });
  expect(JSON.stringify(listed.props.children.props)).not.toContain("61234");
  costs.mockRejectedValue(new Error("Cost catalogue unavailable"));
  await expect(products()).rejects.toThrow("Cost catalogue unavailable");
});
