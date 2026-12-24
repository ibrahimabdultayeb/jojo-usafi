import { afterEach, describe, expect, it, vi } from "vitest";
import { afterPageUnlock, isPageLocked, isTopModal, lockPageScroll } from "./scroll-lock";

/** `gutter` is the space a classic scrollbar takes; overlay scrollbars take none. */
function setup(gutter = 8) {
  const initial = {
    overflowX: "", overflowY: "scroll", overflowAnchor: "", overscrollBehaviorX: "", overscrollBehaviorY: "",
    paddingRight: "2px", scrollbarGutter: "stable",
  };
  const style = { ...initial, overflow: "", overscrollBehavior: "" };
  const root = { style, getBoundingClientRect: () => ({ width: 1200 - gutter }) };
  const doc = Object.assign(new EventTarget(), { documentElement: root });
  const scroll = new EventTarget();
  const page = {
    innerWidth: 1200, scrollY: 712, scrollX: 0, scrollTo: vi.fn(),
    addEventListener: scroll.addEventListener.bind(scroll), removeEventListener: scroll.removeEventListener.bind(scroll),
  };
  vi.stubGlobal("document", doc);
  vi.stubGlobal("window", page);
  vi.stubGlobal("location", { href: "/shop" });
  vi.stubGlobal("getComputedStyle", () => style);
  const frames = new Map<number, () => void>();
  let frame = 0;
  vi.stubGlobal("requestAnimationFrame", (fn: () => void) => {
    frames.set(++frame, fn);
    return frame;
  });
  vi.stubGlobal("cancelAnimationFrame", (id: number) => frames.delete(id));
  const paint = () => {
    frames.forEach(fn => fn());
    frames.clear();
  };
  return { page, style, initial, doc, paint, scroll };
}

afterEach(() => vi.unstubAllGlobals());

describe("modal page scroll lock", () => {
  it("counts independent owners and keeps the scrollbar throughout", async () => {
    const { style, initial, page, paint } = setup();
    const first = {} as HTMLElement, second = {} as HTMLElement;
    const a = lockPageScroll(first);
    const b = lockPageScroll(second);
    expect(isTopModal(second)).toBe(true);
    expect(isPageLocked()).toBe(true);
    expect(style.overflow).toBe("");
    a();
    a();
    await Promise.resolve();
    expect(isTopModal(second)).toBe(true);
    expect(isPageLocked()).toBe(true);
    page.scrollY = 750;
    b();
    await Promise.resolve();
    expect(isPageLocked()).toBe(false);
    paint();
    expect(style).toMatchObject(initial);
    expect(page.scrollTo).toHaveBeenLastCalledWith({ left: 0, top: 712, behavior: "instant" });
  });

  it("keeps the same lock across a handover and never restores the old route's scroll", async () => {
    const { page, style, initial, paint } = setup();
    const menu = lockPageScroll({} as HTMLElement);
    menu();
    const search = lockPageScroll({} as HTMLElement);
    await Promise.resolve();
    expect(isPageLocked()).toBe(true);
    expect(page.scrollTo).toHaveBeenCalledTimes(1);
    location.href = "/shop?q=clean";
    page.scrollY = 0;
    search();
    await Promise.resolve();
    paint();
    expect(style).toMatchObject(initial);
    expect(page.scrollTo).toHaveBeenCalledTimes(1);
  });

  it("unlocks immediately and preserves the original anchor across a rapid reopen", async () => {
    const { style, paint } = setup();
    lockPageScroll({} as HTMLElement)();
    await Promise.resolve();
    expect(style.overflowY).toBe("scroll");
    expect(style.overflowAnchor).toBe("none");
    const close = lockPageScroll({} as HTMLElement);
    paint();
    expect(style.overflowAnchor).toBe("none");
    close();
    await Promise.resolve();
    paint();
    expect(style.overflowAnchor).toBe("");
  });

  it("defers the Shop reset until both the sheet and a nested dialog have left", async () => {
    const { paint } = setup();
    const reset = vi.fn();
    const sheet = lockPageScroll({} as HTMLElement);
    const nested = lockPageScroll({} as HTMLElement);
    afterPageUnlock(reset);
    nested();
    await Promise.resolve();
    expect(reset).not.toHaveBeenCalled();
    sheet();
    await Promise.resolve();
    paint();
    expect(reset).toHaveBeenCalledTimes(1);
  });

  it("never hides a scrollbar that takes up space, and holds the page instead", async () => {
    const { page, style, initial, paint, scroll } = setup();
    const unlock = lockPageScroll({} as HTMLElement);
    expect(style.overflow).toBe("");
    expect(style.paddingRight).toBe("2px");
    expect(style.scrollbarGutter).toBe("stable");
    expect(style.overflowAnchor).toBe("none");
    // A drag on the scrollbar snaps back to the locked position.
    page.scrollTo.mockClear();
    page.scrollY = 900;
    scroll.dispatchEvent(new Event("scroll"));
    expect(page.scrollTo).toHaveBeenLastCalledWith({ left: 0, top: 712, behavior: "instant" });
    // A router moving to another page is never pulled back.
    page.scrollTo.mockClear();
    location.href = "/shop?page=2";
    page.scrollY = 0;
    scroll.dispatchEvent(new Event("scroll"));
    expect(page.scrollTo).not.toHaveBeenCalled();
    location.href = "/shop";
    unlock();
    await Promise.resolve();
    paint();
    expect(style).toMatchObject(initial);
    page.scrollTo.mockClear();
    page.scrollY = 400;
    scroll.dispatchEvent(new Event("scroll"));
    expect(page.scrollTo).not.toHaveBeenCalled(); // the hold ends with the lock
  });

  it("hides overflow, without padding, where scrollbars overlay the page", async () => {
    const { style, paint } = setup(0);
    const unlock = lockPageScroll({} as HTMLElement);
    expect(style.overflow).toBe("hidden");
    expect(style.paddingRight).toBe("2px");
    expect(style.scrollbarGutter).toBe("stable");
    unlock();
    await Promise.resolve();
    paint();
    expect(style).toMatchObject({ overflowX: "", overflowY: "scroll", overflowAnchor: "" });
  });

  it("refuses Page Up and Down from a text field, but leaves its typing and caret keys alone", async () => {
    const { doc } = setup();
    class Field { parentElement = null; scrollHeight = 40; clientHeight = 40; scrollWidth = 0; clientWidth = 0; closest(query: string) { return query.startsWith("input") ? this : null; } }
    vi.stubGlobal("Element", Field);
    const field = new Field();
    const unlock = lockPageScroll({ contains: (target: unknown) => target === field } as unknown as HTMLElement);
    const press = (key: string) => {
      const event = Object.assign(new Event("keydown", { cancelable: true }), { key });
      Object.defineProperty(event, "target", { value: field });
      doc.dispatchEvent(event);
      return event.defaultPrevented;
    };
    expect(["PageDown", "PageUp"].map(press)).toEqual([true, true]);
    expect(["ArrowDown", "Home", "End", " ", "a"].map(press)).toEqual([false, false, false, false, false]);
    unlock();
    await Promise.resolve();
    expect(press("PageDown")).toBe(false);
  });

  it("cancels backdrop swipes and momentum without swallowing pinch zoom", async () => {
    const { doc, paint } = setup();
    vi.stubGlobal("Element", class {});
    const unlock = lockPageScroll({} as HTMLElement);
    const fire = (type: string, properties: object) => {
      const event = Object.assign(new Event(type, { cancelable: true }), properties);
      doc.dispatchEvent(event);
      return event.defaultPrevented;
    };
    const finger = (clientY: number) => ({ clientY, clientX: 10 });
    fire("touchstart", { touches: [finger(20)] });
    expect(fire("touchmove", { touches: [finger(80)] })).toBe(true);
    expect(fire("touchmove", { touches: [finger(80), finger(100)] })).toBe(false);
    expect(fire("wheel", { deltaY: -1.25 })).toBe(true);
    expect(fire("wheel", { ctrlKey: true, deltaY: -1.25 })).toBe(false);
    expect(fire("keydown", { key: "PageDown" })).toBe(true);
    unlock();
    await Promise.resolve();
    paint();
    expect(fire("wheel", { deltaY: 8 })).toBe(false);
    expect(fire("keydown", { key: "PageDown" })).toBe(false);
  });
});
