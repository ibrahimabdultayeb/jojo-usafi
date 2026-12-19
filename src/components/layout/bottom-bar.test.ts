import { describe, expect, it } from "vitest";
import { BOTTOM_BAR_ATTR, BOTTOM_BAR_HEIGHT_VAR, claimBottomBar, currentBottomBar } from "./bottom-bar";

/** Minimal stand-in for <html>: only the attribute and style calls the contract uses. */
function fakeRoot() {
  const attrs = new Map<string, string>();
  const props = new Map<string, string>();
  return {
    getAttribute: (name: string) => attrs.get(name) ?? null,
    setAttribute: (name: string, value: string) => void attrs.set(name, value),
    removeAttribute: (name: string) => void attrs.delete(name),
    style: {
      getPropertyValue: (name: string) => props.get(name) ?? "",
      setProperty: (name: string, value: string) => void props.set(name, value),
      removeProperty: (name: string) => void props.delete(name),
    },
  } as unknown as HTMLElement;
}

describe("phone bottom-bar contract", () => {
  it("lets one bar own the bottom edge and restores the previous owner", () => {
    const root = fakeRoot();
    const releaseDock = claimBottomBar("dock", 56, root);
    expect(currentBottomBar(root)).toBe("dock");
    expect(root.style.getPropertyValue(BOTTOM_BAR_HEIGHT_VAR)).toBe("56px");

    const releaseAdd = claimBottomBar("pdp-add", 64, root);
    expect(currentBottomBar(root)).toBe("pdp-add");
    expect(root.style.getPropertyValue(BOTTOM_BAR_HEIGHT_VAR)).toBe("64px");

    releaseAdd();
    expect(currentBottomBar(root)).toBe("dock");
    expect(root.style.getPropertyValue(BOTTOM_BAR_HEIGHT_VAR)).toBe("56px");

    releaseDock();
    expect(root.getAttribute(BOTTOM_BAR_ATTR)).toBeNull();
    expect(root.style.getPropertyValue(BOTTOM_BAR_HEIGHT_VAR)).toBe("");
  });

  it("does not undo a newer claim when an older bar releases", () => {
    const root = fakeRoot();
    const releaseAdd = claimBottomBar("pdp-add", 64, root);
    claimBottomBar("checkout-total", 68, root);
    releaseAdd();
    expect(currentBottomBar(root)).toBe("checkout-total");
  });
});
