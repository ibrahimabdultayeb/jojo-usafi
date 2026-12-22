import { afterEach, describe, expect, it, vi } from "vitest";
import { isTopModal, lockPageScroll } from "./scroll-lock";

function setup() {
  const initial = {
    overflowX: "", overflowY: "scroll", overscrollBehaviorX: "", overscrollBehaviorY: "",
    paddingRight: "2px", scrollbarGutter: "stable",
  };
  const style = { ...initial, overflow: "", overscrollBehavior: "" };
  const root = {
    style, getBoundingClientRect: () => ({ width: style.overflow === "hidden" ? 1200 : 1192 }),
  };
  const doc = Object.assign(new EventTarget(), { documentElement: root });
  const page = { scrollY: 712, scrollX: 0, scrollTo: vi.fn() };
  vi.stubGlobal("document", doc);
  vi.stubGlobal("window", page);
  vi.stubGlobal("location", { href: "/shop" });
  vi.stubGlobal("getComputedStyle", () => style);
  return { page, style, initial };
}

afterEach(() => vi.unstubAllGlobals());

describe("modal page scroll lock", () => {
  it("counts independent owners and compensates the gutter only once", async () => {
    const { style, initial, page } = setup();
    const first = {} as HTMLElement, second = {} as HTMLElement;
    const a = lockPageScroll(first);
    const b = lockPageScroll(second);
    expect(isTopModal(second)).toBe(true);
    expect(style.paddingRight).toBe("10px");
    a();
    a();
    await Promise.resolve();
    expect(isTopModal(second)).toBe(true);
    expect(style.scrollbarGutter).toBe("auto");
    page.scrollY = 750;
    b();
    await Promise.resolve();
    expect(style).toMatchObject(initial);
    expect(page.scrollTo).toHaveBeenLastCalledWith({ left: 0, top: 712, behavior: "instant" });
  });

  it("keeps the same lock across a handover and never restores the old route's scroll", async () => {
    const { page, style, initial } = setup();
    const menu = lockPageScroll({} as HTMLElement);
    menu();
    const search = lockPageScroll({} as HTMLElement);
    await Promise.resolve();
    expect(style.paddingRight).toBe("10px");
    expect(page.scrollTo).toHaveBeenCalledTimes(1);
    location.href = "/shop?q=clean";
    page.scrollY = 0;
    search();
    await Promise.resolve();
    expect(style).toMatchObject(initial);
    expect(page.scrollTo).toHaveBeenCalledTimes(1);
  });
});
