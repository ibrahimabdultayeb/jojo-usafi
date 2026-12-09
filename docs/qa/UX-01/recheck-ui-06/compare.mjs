// UX-01d: evaluate R-1/R-2/R-3 on the main-code run and compare every shared case with the
// accepted UX-01b run. Writes the compact recheck.json. Usage (repo root):
//   node docs/qa/UX-01/recheck-ui-06/compare.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const now = JSON.parse(readFileSync(join(HERE, "raw-measurements.json"), "utf8"));
const before = JSON.parse(readFileSync(join(HERE, "..", "ui-01-review", "measurements.json"), "utf8"));

// Icon name <- first SVG path, from the Icon component's own table.
const iconSrc = readFileSync(join(HERE, "..", "..", "..", "..", "src", "components", "ui", "Icon.tsx"), "utf8");
const iconByPath = new Map();
for (const m of iconSrc.matchAll(/^\s+(\w+):\s*\[(.*)\],?\s*$/gm)) { const first = m[2].match(/"([^"]+)"/)?.[1]; if (first) iconByPath.set(first, m[1]); }
const iconOf = (c) => iconByPath.get(c.panel?.iconPaths?.[0]) ?? (c.panel ? "unknown" : null);

const key = (c) => `${c.width}|${c.mode}|${c.locale}|${c.collapsed ? "C" : "E"}|${c.state}`;
const tally = (arr) => arr.reduce((o, v) => ((o[v] = (o[v] ?? 0) + 1), o), {});

// R-1 ------------------------------------------------------------------------------------
const filtered = now.cases.filter((c) => c.state === "filtered");
const R1 = {
  filteredCases: filtered.length,
  cardClear: { focusOnSearch: filtered.filter((c) => c.afterClear?.isSearch).length, focusOnBody: filtered.filter((c) => c.afterClear?.isBody).length, listRestored: filtered.filter((c) => c.afterClear?.cards > 0).length },
  rowClear: { found: filtered.filter((c) => c.rowClearFound).length, focusOnSearch: filtered.filter((c) => c.afterRowClear?.isSearch).length, focusOnBody: filtered.filter((c) => c.afterRowClear?.isBody).length },
  focusedLabels: tally(filtered.flatMap((c) => [c.afterClear?.label, c.afterRowClear?.label]).filter(Boolean)),
  before: { focusOnBody: before.cases.filter((c) => c.state === "filtered" && c.afterClear?.isBody).length },
};
R1.pass = R1.cardClear.focusOnSearch === filtered.length && R1.rowClear.focusOnSearch === filtered.length && R1.cardClear.focusOnBody === 0 && R1.rowClear.focusOnBody === 0;

// R-3 ------------------------------------------------------------------------------------
const withActions = now.cases.filter((c) => c.panel?.actions?.length);
const rowsOf = (acts) => { // actions whose vertical ranges overlap share a row
  const rows = [];
  for (const a of [...acts].sort((x, y) => x.box.y - y.box.y)) {
    const row = rows.find((r) => r.some((b) => a.box.y < b.box.bottom - 1 && a.box.bottom > b.box.y + 1));
    if (row) row.push(a);
    else rows.push([a]);
  }
  return rows;
};
let sideBySideRows = 0, topMismatch = 0, heightMismatchInRow = 0;
const heights = [];
const perState = {};
for (const c of withActions) {
  for (const a of c.panel.actions) heights.push(Math.round(a.box.h * 2) / 2);
  for (const row of rowsOf(c.panel.actions)) {
    if (row.length < 2) continue;
    sideBySideRows++;
    if (Math.max(...row.map((a) => a.box.y)) - Math.min(...row.map((a) => a.box.y)) > 0.5) topMismatch++;
    if (Math.max(...row.map((a) => a.box.h)) - Math.min(...row.map((a) => a.box.h)) > 0.5) heightMismatchInRow++;
  }
  const s = (perState[c.state] ??= { cases: 0, heights: new Set(), texts: new Set() });
  s.cases++; c.panel.actions.forEach((a) => { s.heights.add(a.box.h); s.texts.add(a.text); });
}
for (const s of Object.values(perState)) { s.heights = [...s.heights]; s.texts = [...s.texts]; }
const R3 = {
  casesWithActions: withActions.length, actionHeights: tally(heights), sideBySideRows, rowsWithTopMismatch: topMismatch, rowsWithHeightMismatch: heightMismatchInRow, perState,
  slowReloadButtonHeights: tally(now.cases.filter((c) => c.slow).map((c) => c.slow.button.h)),
  before: { rowsWithTopMismatch: before.cases.filter((c) => c.panel && c.panel.actionsRowTopsEqual === false && c.width >= 768).length, actionHeights: tally(before.cases.flatMap((c) => c.panel?.actions?.map((a) => a.box.h) ?? [])) },
};
R3.pass = Object.keys(R3.actionHeights).every((h) => Number(h) === 48) && topMismatch === 0 && heightMismatchInRow === 0;

// R-2 ------------------------------------------------------------------------------------
const routes = {};
for (const c of now.cases) { if (!c.panel) continue; const r = (routes[`${c.mode}-${c.locale}`] ??= {}); (r[c.state] ??= new Set()).add(iconOf(c)); }
const R2 = { perRoute: {}, problems: [] };
for (const [route, states] of Object.entries(routes)) {
  const flat = Object.fromEntries(Object.entries(states).map(([s, set]) => [s, [...set].join("/")]));
  R2.perRoute[route] = flat;
  for (const [s, v] of Object.entries(flat)) if (v.includes("/")) R2.problems.push(`${route}: ${s} icon varies (${v})`);
  for (const s of ["forbidden", "signed-out"]) if (flat[s] !== "shield") R2.problems.push(`${route}: ${s} is ${flat[s]}, not shield`);
  const others = ["empty", "filtered", "error"].map((s) => flat[s]);
  const all = [flat.forbidden, ...others];
  if (new Set(all).size !== all.length) R2.problems.push(`${route}: icons not distinct across forbidden/empty/filtered/error (${all.join(",")})`);
}
// The UX-01b run did not record icon paths; its icons are known from source at 1a4dc89.
R2.beforeUX01b = "source: forbidden and inventory first-use empty both used 'package' (CatalogueStates.tsx:12,34); review-ui-01.md R-2";
R2.pass = R2.problems.length === 0;

// Regressions ----------------------------------------------------------------------------
const prev = new Map(before.cases.map((c) => [key(c), c]));
const metrics = {
  overflowX: (c) => c.overflowX, routeContentX: (c) => c.routeContentX, pageErrors: (c) => c.pageErrors?.length ?? 0,
  "loader.dxWorkspace": (c) => c.loader?.dxWorkspace, "loader.dyWorkspace": (c) => c.loader?.dyWorkspace, "loader.sectionHasCard": (c) => c.loader?.sectionHasCard,
  "slow.insideViewport": (c) => c.slow?.insideViewport, "slow.overlapsLoader": (c) => c.slow?.overlapsLoader,
  "panel.isCard": (c) => c.panel?.isCard, "panel.tone": (c) => c.panel?.tone, "panel.gapAbove": (c) => c.panel?.gapAbove, "panel.gapBelowToViewport": (c) => c.panel?.gapBelowToViewport,
  "panel.contentDxState": (c) => c.panel?.contentDxState, "panel.contentDxWorkspace": (c) => c.panel?.contentDxWorkspace, "panel.contentDyWorkspace": (c) => c.panel?.contentDyWorkspace,
  "panel.iconDxHeading": (c) => c.panel?.iconDxHeading, "panel.heading.size": (c) => c.panel?.heading.size, "panel.heading.contrast": (c) => c.panel?.heading.contrast,
  "panel.body.size": (c) => c.panel?.body.size, "panel.body.contrast": (c) => c.panel?.body.contrast, "panel.body.role": (c) => c.panel?.body.role,
  "panel.clippedTexts": (c) => c.panel?.texts.filter((t) => t.clipped || t.ellipsis).length, "panel.actionContrastMin": (c) => c.panel ? Math.min(...c.panel.actions.map((a) => a.contrast)) : undefined,
  "panel.heading.text": (c) => c.panel?.heading.text, "panel.body.text": (c) => c.panel?.body.text, afterRetryLoader: (c) => c.afterRetryLoader,
};
const diffs = {};
let compared = 0;
for (const c of now.cases) {
  const p = prev.get(key(c)); if (!p) continue; compared++;
  for (const [name, get] of Object.entries(metrics)) {
    const a = get(p), b = get(c);
    const same = typeof a === "number" && typeof b === "number" ? Math.abs(a - b) <= 0.5 : a === b;
    if (!same) { const d = (diffs[name] ??= { count: 0, examples: [] }); d.count++; if (d.examples.length < 3) d.examples.push({ case: key(c), before: a, now: b }); }
  }
}
const out = {
  task: "UX-01d", fixture: "docs/qa/UI-06/fixture.tsx built from main source by recheck-ui-06/build-fixture.mjs", capturedAt: now.capturedAt,
  cases: now.cases.length, comparedWithUX01b: compared, overflowCases: now.cases.filter((c) => c.overflowX).length, pageErrorCases: now.cases.filter((c) => c.pageErrors?.length).length,
  R1, R2, R3, regressions: diffs,
  images: now.cases.flatMap((c) => [c.screenshot, c.screenshotAfterClear]).filter(Boolean),
};
writeFileSync(join(HERE, "recheck.json"), JSON.stringify(out, null, 1));
console.log(JSON.stringify({ cases: out.cases, compared, overflow: out.overflowCases, errors: out.pageErrorCases, R1: R1.pass, R2: R2.pass, R3: R3.pass, regressionMetrics: Object.fromEntries(Object.entries(diffs).map(([k, v]) => [k, v.count])) }, null, 1));
