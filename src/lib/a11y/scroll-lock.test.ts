import { afterEach, describe, expect, it, vi } from "vitest";
import { afterPageUnlock, isTopModal, lockPageScroll } from "./scroll-lock";

function setup() {
  const initial = {
    overflowX: "", overflowY: "scroll", overflowAnchor: "", overscrollBehaviorX: "", overscrollBehaviorY: "",
    paddingRight: "2px", scrollbarGutter: "stable",
  };
  const style = { ...initial, overflow: "", overscrollBehavior: "" };
  const root = {
    style, getBoundingClientRect: () => ({ width: style.overflow === "hidden" ? 1200 : 1192 }),
  };
  const doc = Object.assign(new EventTarget(), { documentElement: root });
  const page = { innerWidth: 1200, scrollY: 712, scrollX: 0, scrollTo: vi.fn() };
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
  return { page, style, initial, doc, paint };
}

afterEach(() => vi.unstubAllGlobals());

describe("modal page scroll lock", () => {
  it("counts independent owners and compensates the gutter only once", async () => {
    const { style, initial, page, paint } = setup();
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
    expect(style.paddingRight).toBe("10px");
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
