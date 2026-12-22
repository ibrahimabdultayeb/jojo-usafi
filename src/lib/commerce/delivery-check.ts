import type { Quote } from "./checkout";

// A stock rejection is a real quote. Keep its specific cart guidance instead
// of replacing it with a connection error or retrying an order.
export function deliveryCheckIssue(
  area: string, result: Pick<Quote, "ok" | "zone" | "problems"> | null | undefined,
) {
  if (!area || result === undefined) return null;
  if (!result) return "checkUnavailable";
  if (result.problems.some(problem => problem.kind === "zone_unavailable")) return "areaUnavailable";
  if (result.ok && result.zone?.slug !== area) return "checkUnavailable";
  return null;
}
