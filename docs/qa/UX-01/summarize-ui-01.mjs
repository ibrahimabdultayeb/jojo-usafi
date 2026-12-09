// Prints one line per case from ui-01-review/measurements*.json (UX-01b).
// Usage: node docs/qa/UX-01/summarize-ui-01.mjs [file] [filter-substring]
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const file = process.argv[2] ?? join(dirname(fileURLToPath(import.meta.url)), "ui-01-review", "measurements.json");
const filter = process.argv[3] ?? "";
const { cases } = JSON.parse(readFileSync(file, "utf8"));
for (const c of cases) {
  const id = `${c.width}x${c.height} ${c.mode} ${c.locale} ${c.collapsed ? "C" : "E"} ${c.state}`;
  const parts = [id, `ovf=${c.overflowX}`, `gut=${c.gutter}`, `side=${c.sidebarWidth}`, `x0=${c.routeContentX}`];
  if (c.loader) parts.push(`loader dx=${c.loader.dxWorkspace} dy=${c.loader.dyWorkspace} lat=${c.loader.latticeDxWorkspace}/${c.loader.latticeDyWorkspace} card=${c.loader.sectionHasCard}`);
  if (c.slow) parts.push(`slow inVP=${c.slow.insideViewport} overlap=${c.slow.overlapsLoader} btnH=${c.slow.button?.h}`);
  if (c.panel) {
    const s = c.panel;
    parts.push(`card=${s.isCard} tone=${s.tone} gapA=${s.gapAbove} gapB=${s.gapBelowToViewport} h=${s.box.h} cDxS=${s.contentDxState} cDxW=${s.contentDxWorkspace} cDyW=${s.contentDyWorkspace} iconDx=${s.iconDxHeading}`);
    parts.push(`H=${s.heading.tag}/${s.heading.size}/${s.heading.contrast} P=${s.body.size}/${s.body.contrast}`);
    parts.push(`acts=${s.actions.map((a) => `${a.text}:${a.box.w}x${a.box.h}:lum${a.bgLuminance}:c${a.contrast}`).join("|")} sameRow=${s.actionsRowTopsEqual}`);
    const clipped = s.texts.filter((t) => t.clipped || t.ellipsis);
    if (clipped.length) parts.push(`CLIPPED=${clipped.map((t) => t.text).join("|")}`);
  }
  if (c.afterClear) parts.push(`afterClear=${c.afterClear.isBody ? "BODY" : c.afterClear.tag + ":" + c.afterClear.label}`);
  if ("afterRetryLoader" in c) parts.push(`retry->loader=${c.afterRetryLoader}`);
  if (c.pageErrors?.length) parts.push(`ERR=${c.pageErrors.length}`);
  const line = parts.join(" ");
  if (!filter || line.includes(filter)) console.log(line);
}
