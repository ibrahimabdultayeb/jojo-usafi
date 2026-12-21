import type { Dictionary } from "@/lib/i18n";

/** Definitions live in the 20261222191000 migration, on top of S8's due logic. */
export const rhythmLanes = ["now", "soon", "later"] as const;
export type RhythmLane = typeof rhythmLanes[number];

export function rhythmControls({ adminRhythm: t, adminToolbar: bar }: Dictionary) {
  const columns = rhythmLanes.map(id => ({ id, title: { now: t.now, soon: t.soon, later: t.laterLane }[id] }));
  return {
    columns,
    facets: [{ key: "timing", label: t.timing, options: columns.map(c => ({ value: c.id, label: c.title })) }],
    sorts: [
      { value: "due", label: t.sortDue }, { value: "name", label: bar.name },
      { value: "most", label: bar.most }, { value: "recent", label: t.sortRecent },
    ],
  };
}
