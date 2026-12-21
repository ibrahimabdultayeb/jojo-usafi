/**
 * Which dictionary keys the Kiswahili review sheet covers, and which admin area
 * each belongs to. Sources: the "Kiswahili for native review" sections of
 * docs/qa/ANALYTICS-S1 to S16 and S0d, and the "PENDING NATIVE REVIEW" markers
 * in src/lib/i18n/dictionaries/sw.ts. Strings that no longer exist simply do
 * not match, so they drop out on the next run.
 */

const JOURNEY_S14 = /^journey\.(linked|taggedLink|tagged|taggedHint|untagged|withOrder|noTagged|rate(Sessions|Orders|Without)\w*|campaigns\..+|share\..+)$/;
const JOURNEY_S15 = /^journey\.(splitBy|splitTitles\..+|splitHint|splitNone|otherGroups|includes|sessionsOne|sessionsMany|weakest|weakestHint|exits|exitsHint|noExits|exitPages\..+|abandoned|abandonedHint|allSessions|reachedCheckout|notSent|noAbandoned)$/;
/** The opening-hours editor in Store Settings; the rest of adminSpeed is the Progress page's Order speed. */
const HOURS = /^adminSpeed\.(hours|tab|note|open|closed|from|to|next|edit|save|saved|invalid|conflict|saveFailed|missing|day)$/;
const ACTIVITY = new Set([
  "admin.activity.actions.goalSet", "admin.activity.fields.target", "admin.activity.fields.target_percent",
  "admin.activity.fields.starts_on", "admin.activity.fields.opening_hours",
]);

/**
 * Areas in the order the sheet shows them. `where` turns a key into a plain
 * description of the page and section; `slice` names the report that flagged it.
 */
export const AREAS = [
  {
    id: "overview", title: "Overview (the first page staff see every day)",
    match: key => /^adminOverview\.(briefing|alerts|weekly)\./.test(key),
    slice: key => key.includes(".briefing.") ? "S6" : key.includes(".alerts.") ? "S5" : "S4",
  },
  {
    id: "progress", title: "Progress page: weekly scorecard and verdicts",
    match: key => /^adminProgress\.(verdicts|states|reasons|notes|holidays|page|groups|metrics|samples)\./.test(key) || key.startsWith("admin.more.items.progress."),
    slice: key => /^adminProgress\.(verdicts|states|reasons|notes|holidays)\./.test(key) && !/None$/.test(key) ? "S1" : "S3",
  },
  { id: "changes", title: "Progress page: What changed", match: key => key.startsWith("adminProgress.changes."), slice: () => "S10" },
  { id: "records", title: "Progress page: Records and streaks", match: key => key.startsWith("adminProgress.records."), slice: () => "S11" },
  { id: "service", title: "Progress page: Deliveries by zone and reason", match: key => key.startsWith("adminProgress.service."), slice: () => "S12" },
  { id: "goals", title: "Goals (Progress page and Overview)", match: key => key.startsWith("adminGoals."), slice: () => "S9" },
  { id: "speed", title: "Progress page: Order speed", match: key => key.startsWith("adminSpeed.") && !HOURS.test(key), slice: () => "S13" },
  { id: "hours", title: "Store Settings: Opening hours", match: key => HOURS.test(key), slice: () => "S13" },
  {
    id: "reorder", title: "Reports: Reorder list and its settings",
    match: key => key.startsWith("adminReorder.") || key.startsWith("admin.more.items.reorder."), slice: () => "S7",
  },
  { id: "rhythm", title: "Reports: Regular customers", match: key => key.startsWith("adminRhythm."), slice: () => "S8" },
  {
    id: "journey", title: "Website Journey",
    match: key => JOURNEY_S14.test(key) || JOURNEY_S15.test(key) || key.startsWith("journey.opportunities."),
    slice: key => JOURNEY_S14.test(key) ? "S14" : JOURNEY_S15.test(key) ? "S15" : "S16",
  },
  { id: "activity", title: "Activity Log", match: key => ACTIVITY.has(key), slice: key => key.endsWith("opening_hours") ? "S13" : "S9" },
];

export function areaOf(key) {
  return AREAS.find(area => area.match(key));
}
