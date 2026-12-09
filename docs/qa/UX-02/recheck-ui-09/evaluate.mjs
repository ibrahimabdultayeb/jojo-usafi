// UX-02b: apply the K-2/K-3/K-4 acceptance conditions to this folder's measurements.json and
// tabs.json, compare homepage layout with the UX-02 baseline, and write the compact recheck.json.
// Usage (repo root): node docs/qa/UX-02/recheck-ui-09/evaluate.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const now = JSON.parse(readFileSync(join(HERE, "measurements.json"), "utf8"));
const tabs = JSON.parse(readFileSync(join(HERE, "tabs.json"), "utf8"));
const base = JSON.parse(readFileSync(join(HERE, "..", "measurements.json"), "utf8"));
const pages = now.pages;
const keys = Object.keys(pages).filter((k) => /^(sw|en)-\d+$/.test(k));
const width = (k) => Number(k.split("-")[1]);

// K-2 --------------------------------------------------------------------------------------
const k2 = keys.filter((k) => [390, 430, 768].includes(width(k))).map((k) => {
  const s = pages[k].badgeSimulation?.withSoldOut;
  const live = pages[k].shop?.badges?.card ?? [];
  const row = s && {
    key: k, badge: `${s.badge.text} ${s.badge.w}x${s.badge.h} L${s.badge.lines}`, pill: `${s.pill.text} ${s.pill.w}x${s.pill.h} L${s.pill.lines}`,
    pillRightVsCard: s.pillRightPastCard, badgeRightVsCard: s.badgeRightPastCard, pillOnSecondRow: s.pillWrappedToSecondRow, overlap: s.overlap,
    liveBadges: { count: live.length, oneLine: live.filter((b) => b.lines === 1).length, clipped: live.filter((b) => b.clipped).length },
  };
  if (row) row.pass = s.badge.lines === 1 && s.pill.lines === 1 && s.badge.h <= 23 && s.pill.h <= 23 && s.pillRightPastCard <= -12 && s.badgeRightPastCard <= -12 && !s.overlap
    && row.liveBadges.oneLine === live.length && row.liveBadges.clipped === 0;
  return row ?? { key: k, pass: false, missing: true };
});
const featured = keys.map((k) => ({ key: k, ...pages[k].badgeSimulation?.featured }));

// K-3 --------------------------------------------------------------------------------------
const PARTS = ["eyebrow", "heading", "brands", "cta"];
const k3 = keys.map((k) => {
  const tiles = pages[k].needsTileText ?? [];
  const hits = tiles.flatMap((t, i) => PARTS.filter((p) => t[p]?.overlapsImageBox).map((p) => `tile0${i + 1}.${p}=${t[p].overlapsImageBox}`));
  return { key: k, tiles: tiles.length, headingLines: tiles.map((t) => t.heading?.lines), overlaps: hits, pass: tiles.length > 0 && hits.length === 0 };
});

// K-4 --------------------------------------------------------------------------------------
const tc = tabs.cases;
const k4 = {
  filters: tabs.summary.filters,
  normal: { cases: tc.filter((c) => !c.throttled).length, settledVisible: tc.filter((c) => !c.throttled && c.settled?.visible).length, visibleInFirstStripFrame: tc.filter((c) => !c.throttled && c.visibleAtFirstStripFrame).length },
  throttled: { cases: tc.filter((c) => c.throttled).length, settledVisible: tc.filter((c) => c.throttled && c.settled?.visible).length, visibleInFirstStripFrame: tc.filter((c) => c.throttled && c.visibleAtFirstStripFrame).length, stripAfterFcpMs: tc.filter((c) => c.throttled).map((c) => c.stripAtMs - c.fcpMs) },
  pageScrolled: tc.filter((c) => c.settled?.pageScrollY).length,
  examples: tc.filter((c) => /kitchen/.test(c.url) && !c.throttled).map((c) => ({ case: `${c.loc}-${c.w} ${c.url}`, active: c.settled.text, activeSpan: `${c.settled.activeLeft}-${c.settled.activeRight} of ${c.settled.stripW}`, scrollLeft: c.settled.scrollLeft })),
};
k4.pass = k4.normal.cases > 0 && k4.normal.visibleInFirstStripFrame === k4.normal.cases && k4.throttled.visibleInFirstStripFrame === k4.throttled.cases && k4.pageScrolled === 0;

// Homepage regression scan vs UX-02 (same locale/width keys) ---------------------------------
const homeFacts = (p) => p?.home?.layout && {
  overflowX: p.home.layout.overflowX, h1: p.home.layout.h1.map((f) => `${f.w}x${f.h} L${f.lines}`).join(" "),
  heroActions: p.home.layout.heroActions.map((f) => `${f.w}x${f.h}`).join(" "), sections: p.home.layout.sectionHeadings.map((f) => `L${f.lines}`).join(" "),
  nav: p.home.layout.nav.map((f) => f.w).join(" "), clipped: p.home.layout.clippedAnywhere.filter((t) => !/Skip to|Rukia|View product|Tazama bidhaa/.test(t)),
};
const home = keys.map((k) => {
  const a = homeFacts(base.pages[k]), b = homeFacts(pages[k]);
  const changes = a ? Object.keys(b).filter((f) => JSON.stringify(a[f]) !== JSON.stringify(b[f])).map((f) => ({ field: f, before: a[f], now: b[f] })) : "no UX-02 baseline";
  return { key: k, overflowX: b.overflowX, unexpectedClipped: b.clipped, changes };
});

// Errors (incl. React #418) across every load ---------------------------------------------
const errors = {
  capture: Object.fromEntries(keys.map((k) => [k, pages[k].errors ?? []]).filter(([, e]) => e.length)),
  extra: Object.fromEntries(keys.map((k) => [k, pages[k].extraErrors ?? []]).filter(([, e]) => e.length)),
  tabs: tabs.errors,
};
const all418 = JSON.stringify(errors).match(/418/g)?.length ?? 0;

const out = {
  task: "UX-02b", server: "next start (production build) :3005, CSP enforced (bypassCSP=false)", capturedAt: now.capturedAt, soldOutClass: now.soldOutClass,
  K2: { pass: k2.every((r) => r.pass), rows: k2, featuredSimulated: featured },
  K3: { pass: k3.every((r) => r.pass), rows: k3 },
  K4: k4, homeRegressionScan: home, errors, react418Mentions: all418,
  images: now.images.map((i) => `${i.file} ${i.kb}KB`),
};
writeFileSync(join(HERE, "recheck.json"), JSON.stringify(out, null, 1));
console.log(JSON.stringify({ K2: out.K2.pass, K3: out.K3.pass, K4: k4.pass, react418: all418, homeChanges: home.map((h) => `${h.key}:${Array.isArray(h.changes) ? h.changes.map((c) => c.field).join("+") || "none" : h.changes}`) }));
