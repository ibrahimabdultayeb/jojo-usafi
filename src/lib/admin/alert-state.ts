import type { OverviewAlert } from "./alerts";
import type { BriefingLine } from "./briefing";

export const dismissalKey = (staffId: string) => "jojo:alerts:v1:" + staffId;

export function dismissedToday(raw: string | null, day: string): string[] {
  try {
    const value = raw && JSON.parse(raw);
    if (value?.day === day && Array.isArray(value.ids)) {
      return value.ids.filter((id: unknown) => typeof id === "string");
    }
  } catch { /* Ignore incomplete device data. */ }
  return [];
}

// F2 slot four. Use the more specific warning once when a briefing topic
// overlaps. A failed read is different from a successful empty result.
export function withTopAlert(lines: BriefingLine[], top: OverviewAlert | null | undefined): BriefingLine[] {
  if (top === undefined) return lines;
  const facts = lines.filter(line => line.topic !== "quiet");
  if (top === null) return facts;
  const alert: BriefingLine = { topic: "alert", href: top.href ?? "#overview-alerts", text: top.text };
  const stockAlert = top.kind === "out_of_stock" || top.kind === "running_out";
  const first = facts.filter(line => line.topic === "progress"
    || (line.topic === "waiting" && top.kind !== "waiting")
    || (line.topic === "stock" && !(stockAlert && top.id === top.kind + ":" + line.sku)));
  if (top.kind === "waiting") first.unshift(alert);
  else first.push(alert);
  const last = facts.filter(line => line.topic === "deliveries" || line.topic === "cash");
  const failed = facts.find(line => line.topic === "failed");
  if (failed && top.kind !== "zone" && first.length + last.length < 5) first.push(failed);
  return [...first, ...last].slice(0, 5);
}
