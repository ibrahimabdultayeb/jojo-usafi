/**
 * Pure helpers for the kit Counter (no DOM, no React) so the rules are testable.
 *
 * A formatted number ("6,026,130", "6.0M", "0.2") is split into slots keyed by
 * their position from the RIGHT, so the ones digit keeps its key when the number
 * grows a digit. Digit slots carry the digit to show; the browser rolls a digit
 * only when that value changes, so an unchanged value produces identical slots
 * and nothing can animate.
 */
export type CounterSlot =
  | { key: string; kind: "digit"; digit: number }
  | { key: string; kind: "symbol"; text: string };

export function counterSlots(text: string): CounterSlot[] {
  const chars = [...text];
  return chars.map((char, index) => {
    const key = "p" + (chars.length - 1 - index);
    return /^[0-9]$/.test(char)
      ? { key, kind: "digit", digit: Number(char) }
      : { key, kind: "symbol", text: char };
  });
}

/** Positions whose shown digit or symbol differs between two formatted values. */
export function changedSlots(previous: string | null, next: string): string[] {
  if (previous === null) return [];
  const before = new Map(counterSlots(previous).map(slot => [slot.key, slot]));
  return counterSlots(next).filter(slot => {
    const old = before.get(slot.key);
    if (!old || old.kind !== slot.kind) return true;
    return slot.kind === "digit" ? old.kind === "digit" && old.digit !== slot.digit : old.kind === "symbol" && old.text !== slot.text;
  }).map(slot => slot.key);
}

export const defaultCounterFormat = (value: number) => value.toLocaleString("en-TZ");

export interface CounterInput {
  value: number | null;
  format?: (value: number) => string;
  srPrefix?: string;
  srSuffix?: string;
  empty?: string;
  emptyLabel?: string;
  /** `false`, or the visitor's reduced-motion setting, shows the value at once. */
  animate?: boolean;
  reducedMotion?: boolean;
}

export type CounterView =
  | { kind: "empty"; visible: string; spoken: string }
  | { kind: "number"; text: string; spoken: string; still: boolean; slots: CounterSlot[] };

/** Everything the Counter draws, decided without touching the page. */
export function counterView({ value, format = defaultCounterFormat, srPrefix, srSuffix, empty = "—", emptyLabel,
  animate = true, reducedMotion = false }: CounterInput): CounterView {
  if (value === null || !Number.isFinite(value)) return { kind: "empty", visible: empty, spoken: emptyLabel ?? empty };
  const text = format(value);
  return {
    kind: "number",
    text,
    spoken: [srPrefix, text, srSuffix].filter(Boolean).join(" "),
    still: !animate || reducedMotion,
    slots: counterSlots(text),
  };
}
