import type { Dictionary } from "@/lib/i18n";

/** Board columns, Owner and Manager only. Definitions live in the 20261222190000 migration. */
export const customerLanes = ["new", "returning", "due", "quiet"] as const;
export const customerGroups = ["none", "first", "repeat"] as const;
export type CustomerLane = typeof customerLanes[number];

export function customerControls({ adminToolbar: t, admin }: Dictionary) {
  return {
    facets: [{ key: "filter", label: t.orders, options: customerGroups.map(value => ({ value, label: t[value] })) }],
    sorts: [
      { value: "newest", label: t.newest }, { value: "oldest", label: t.oldest },
      { value: "name", label: t.name }, { value: "most", label: t.most },
    ],
    columns: customerLanes.map(id => ({ id, title: admin.customers.lanes[id] })),
  };
}
