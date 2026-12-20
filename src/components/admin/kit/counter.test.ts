import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { changedSlots, counterSlots, counterView } from "./counter-slots";

// Counter.tsx draws exactly what counterView returns (TSX can't load in this
// Node test runner); the browser checks in docs/qa/ADMIN-UI-KIT-A cover the DOM.
const digits = (view: ReturnType<typeof counterView>) =>
  view.kind === "number" ? view.slots.map(s => (s.kind === "digit" ? s.digit : s.text)).join("") : null;

describe("kit Counter", () => {
  it("shows the final value: spoken in full, every digit slot on its final digit", () => {
    const view = counterView({ value: 6026130, srPrefix: "TSh" });
    expect(view).toMatchObject({ kind: "number", text: "6,026,130", spoken: "TSh 6,026,130", still: false });
    expect(digits(view)).toBe("6,026,130");
  });

  it("uses the caller's formatter (compact money, decimals)", () => {
    const view = counterView({ value: 24_400_000, format: n => (n / 1e6).toFixed(1) + "M", srSuffix: "shillings" });
    expect(view).toMatchObject({ text: "24.4M", spoken: "24.4M shillings" });
  });

  it("shows the empty mark with a spoken label when there is no value", () => {
    expect(counterView({ value: null, emptyLabel: "No data yet" })).toEqual({ kind: "empty", visible: "—", spoken: "No data yet" });
    expect(counterView({ value: Number.NaN })).toEqual({ kind: "empty", visible: "—", spoken: "—" });
  });

  it("reduced motion shows the value at once (still), and the CSS removes the roll", () => {
    expect(counterView({ value: 42, reducedMotion: true })).toMatchObject({ still: true, text: "42" });
    expect(counterView({ value: 42, animate: false })).toMatchObject({ still: true });
    const css = readFileSync(new URL("./kit.css", import.meta.url), "utf8");
    expect(css).toContain(".kit-counter--still .kit-counter__strip { transition: none; }");
    expect(css).toContain("@media (prefers-reduced-motion: reduce) { .kit-counter__strip { transition: none; } }");
  });

  it("does not re-animate on an equal value: identical view, nothing changed", () => {
    expect(counterView({ value: 279797 })).toEqual(counterView({ value: 279797 }));
    expect(changedSlots("6,026,130", "6,026,130")).toEqual([]);
  });

  it("keys digits from the right, so only the digits that changed roll", () => {
    expect(changedSlots("21", "20")).toEqual(["p0"]);
    expect(changedSlots("999", "1,000")).toEqual(["p4", "p3", "p2", "p1", "p0"]);
    expect(counterSlots("1,000")[1]).toEqual({ key: "p3", kind: "symbol", text: "," });
    expect(changedSlots(null, "5")).toEqual([]);
  });

  it("measures nothing: the CSS rolls a strip by its own height, no JS layout reads", () => {
    const tsx = readFileSync(new URL("./Counter.tsx", import.meta.url), "utf8");
    expect(tsx).not.toMatch(/getBoundingClientRect|offsetWidth|offsetHeight|ResizeObserver|requestAnimationFrame/);
  });
});
