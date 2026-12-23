import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { parseOverviewRange } from "@/lib/admin/dashboard-range";
import type { Traffic } from "@/lib/admin/journey";
import { readFileSync } from "node:fs";
import ts from "typescript";
import * as journey from "@/lib/admin/journey";
import * as format from "@/lib/admin/format";
import * as i18n from "@/lib/i18n";

// The Next tsconfig preserves JSX. Compile the server components in isolation.
function load(file: string, extra: Record<string, unknown>) {
  const code = ts.transpileModule(readFileSync("src/components/admin/overview/"+file+".tsx","utf8"), {
    compilerOptions: { jsx:ts.JsxEmit.React, module:ts.ModuleKind.CommonJS, target:ts.ScriptTarget.ES2022 },
  }).outputText;
  const modules: Record<string, unknown> = {
    "@/components/admin/kit/AdminIcon": { AdminIcon: () => null },
    "@/lib/admin/format":format, "@/lib/admin/journey":journey, "@/lib/i18n":i18n,
    "./Figures": { CardCover: () => null, Figure: ({ value, kind }: { value: number; kind?: string }) =>
      kind === "money" ? format.formatTsh(value) : value.toLocaleString("en-TZ") },
    "next/link": ({ href, children }: React.PropsWithChildren<{ href: string }>) => React.createElement("a", { href }, children),
    "./overview.module.css":{default:{}}, "./journey.module.css":{default:{}}, ...extra,
  };
  const exports = {};
  new Function("require","exports","React",code)((id:string)=>modules[id],exports,React);
  return exports;
}
const { Definitions, JourneyTotals } = load("JourneySummary",{
  "./DashboardCard":load("DashboardCard",{}),
}) as typeof import("./JourneySummary");

const range = parseOverviewRange({from:"2026-12-13",to:"2026-12-19"});
const period = { completed_orders:4, aov_tzs:76543, sessions:0, sessions_with_order:0, conversion:null };
const report: Traffic = {
  ...range.query, current:period, previous:period, time_zone:"Africa/Dar_es_Salaam",
  tracking_since:"2026-12-18T21:00:00Z", retained_from:"2025-11-19T00:00:00Z",
  refreshed_at:"2026-12-19T11:00:00Z",
};
function render(data: Traffic | null, role: "owner" | "order_staff" = "owner") {
  return renderToStaticMarkup(React.createElement(JourneyTotals,{
    range, locale:"en", retry:"/admin?range=7d", role, report:data,
  }));
}

it("renders the missing interval, EAT date and a real zero on a partially tracked range",()=>{
  const markup = renderToStaticMarkup(React.createElement(Definitions,{range,locale:"en",meta:report}));
  expect(markup).toContain('data-covered="false"');
  expect(markup).toContain('data-covered="true"');
  expect(markup).toContain("Tracking since 19 Dec 2026");
  expect(render(report)).toMatch(/#sources">0<\/a>/);
  expect(render(report)).toContain("Previous · Not tracked yet");
});

it("shows completed sales before tracking and never emits a money value for Order staff",()=>{
  const before = {...report,tracking_since:null};
  expect(render(before)).toContain("76,543");
  const counts = render(before,"order_staff");
  expect(counts).toContain("Completed orders");
  expect(counts).not.toMatch(/76,543|TZS|TSh|Average order value/);
  expect(counts).toMatch(/#sources">Not tracked yet<\/a>/);
  expect(render(before)).toMatch(/#funnel">Not tracked yet<\/a>/);
});

it("preserves retry filters on failure and does not substitute activity",()=>{
  const html = render(null);
  expect(html).toContain('href="/admin?range=7d"');
  expect(html).not.toMatch(/Not tracked yet|#sources/);
});
