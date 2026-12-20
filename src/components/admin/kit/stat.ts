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

/** Coalesce a burst of pointer events, keeping only the latest viewport point.
 * The fixed gradient uses client coordinates directly, without reading layout. */
export function createSpotlight(paint: (position: string) => void) {
  let frame: number | null = null;
  let x = 0, y = 0;
  function move(clientX: number, clientY: number) {
    x = clientX;
    y = clientY;
    if (frame !== null) return;
    frame = requestAnimationFrame(() => {
      frame = null;
      paint(`${x}px ${y}px`);
    });
  }
  function cancel() {
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null;
  }
  return { move, cancel };
}
