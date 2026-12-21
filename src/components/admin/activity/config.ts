import type { Dictionary } from "@/lib/i18n";
import { options } from "../toolbar/model";

export const activitySources = ["audit", "orders", "inventory"] as const;

/**
 * Order staff only ever see order events, so the event-type filter is offered to
 * Owner and Manager only. "Recorded by" lists every name in the whole log (sent
 * by the server); requested names are kept so a shared link still parses first.
 */
export function activityControls({ adminToolbar: t }: Dictionary, catalogue: boolean, actors: readonly string[]) {
  return {
    facets: [
      ...(catalogue ? [{ key: "filter", label: t.source, options: activitySources.map(value => ({ value, label: t[value] })) }] : []),
      { key: "actor", label: t.actor, options: options(actors) },
    ],
    sorts: [{ value: "newest", label: t.newest }, { value: "oldest", label: t.oldest }],
  };
}
