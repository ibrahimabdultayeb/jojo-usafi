/** Pure rules for the kit StatTile (testable without a DOM). */
export type ChangeDirection = "up" | "down" | "flat";

export interface StatChange {
  direction: ChangeDirection;
  /** Visible text, e.g. "9.6%". */
  label: string;
  /** Spoken text, e.g. "Down 9.6% on the previous period". Defaults to the visible label. */
  srLabel?: string;
  /** Set when a rise is bad news (costs, failed deliveries). */
  invert?: boolean;
}

/** Up is good unless inverted; flat is always neutral. Colour is never the only cue (arrow + words). */
export function changeTone({ direction, invert = false }: Pick<StatChange, "direction" | "invert">): "good" | "bad" | "flat" {
  if (direction === "flat") return "flat";
  return (direction === "up") !== invert ? "good" : "bad";
}

/** Pointer position inside a card as CSS percentages for the edge light, from one cached rectangle. */
export function spotPosition(clientX: number, clientY: number, rect: { left: number; top: number; width: number; height: number }) {
  const x = rect.width ? ((clientX - rect.left) / rect.width) * 100 : 50;
  const y = rect.height ? ((clientY - rect.top) / rect.height) * 100 : 0;
  return { x: x.toFixed(1) + "%", y: y.toFixed(1) + "%" };
}
