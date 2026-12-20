import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { switchAttributes, switchKeyAction } from "./switch-state";

// SquishSwitch.tsx spreads switchAttributes() onto its <button> and routes every
// key press through switchKeyAction(); the browser checks cover the live DOM.
describe("kit SquishSwitch", () => {
  it("toggles with Space and Enter, ignores other keys", () => {
    expect(switchKeyAction(" ", { checked: false })).toBe("toggle");
    expect(switchKeyAction("Enter", { checked: true })).toBe("toggle");
    expect(switchKeyAction("Spacebar", { checked: true })).toBe("toggle");
    expect(switchKeyAction("a", { checked: false })).toBeNull();
    expect(switchKeyAction("Tab", { checked: false })).toBeNull();
  });

  it("ignores Space/Enter while disabled or while a save is pending", () => {
    expect(switchKeyAction(" ", { checked: false, disabled: true })).toBeNull();
    expect(switchKeyAction("Enter", { checked: false, pending: true })).toBeNull();
  });

  it("Escape cancels a drag and does nothing otherwise", () => {
    expect(switchKeyAction("Escape", { checked: false, dragging: true })).toBe("cancel");
    expect(switchKeyAction("Escape", { checked: false })).toBeNull();
  });

  it("reports its state with role=switch and aria-checked", () => {
    expect(switchAttributes({ checked: true })).toEqual({ role: "switch", "aria-checked": true, disabled: undefined, "aria-disabled": undefined, "aria-busy": undefined });
    expect(switchAttributes({ checked: false })["aria-checked"]).toBe(false);
  });

  it("disabled uses the real attribute; pending keeps focus, says it's busy", () => {
    expect(switchAttributes({ checked: false, disabled: true })).toMatchObject({ disabled: true, "aria-disabled": undefined });
    expect(switchAttributes({ checked: true, pending: true })).toMatchObject({ disabled: undefined, "aria-disabled": true, "aria-busy": true });
  });

  it("wires the visible label as the accessible name and keeps a 44/48 px target", () => {
    const tsx = readFileSync(new URL("./SquishSwitch.tsx", import.meta.url), "utf8");
    expect(tsx).toContain("aria-labelledby={labelId}");
    expect(tsx).toContain("{...switchAttributes({ checked, disabled, pending })}");
    const css = readFileSync(new URL("./kit.css", import.meta.url), "utf8");
    expect(css).toContain("min-width: var(--kit-target); min-height: var(--kit-target);");
    expect(css).toContain("@media (max-width: 819.98px) { .admin-kit { --kit-target: 48px; } }");
  });
});
