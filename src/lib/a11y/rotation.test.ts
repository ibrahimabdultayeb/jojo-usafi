import { afterEach, describe, expect, it, vi } from "vitest";
import { keepOnRotation } from "./rotation";

const unlock = vi.hoisted(() => ({ locked: false, queue: new Set<() => void>() }));
vi.mock("./scroll-lock", () => ({
  isPageLocked: () => unlock.locked,
  afterPageUnlock(action: () => void) {
    if (unlock.locked) unlock.queue.add(action);
    else action();
  },
}));

function setup({ touch = true, width = 744, height = 1133, gutter = 0, legacy = false, responsive = false } = {}) {
  const axis = (w: number, h: number) => w > h ? "landscape-primary" : "portrait-primary";
  const orientation = Object.assign(new EventTarget(), { type: axis(width, height) });
  const screen = { width, height, orientation: legacy ? undefined : orientation };
  const window = Object.assign(new EventTarget(), {
    innerWidth: width, innerHeight: height, screen, orientation: legacy ? 0 : undefined,
  });
  const rail = new EventTarget() as HTMLElement;
  const root = { clientWidth: width - gutter, style: { overflow: "" } };
  const body = { offsetHeight: 3400 };
  const queue = new Map<number, () => void>();
  let sequence = 0;
  let observer: (() => void) | undefined;
  vi.stubGlobal("navigator", { maxTouchPoints: 0 });
  vi.stubGlobal("matchMedia", () => ({ matches: touch }));
  vi.stubGlobal("document", { documentElement: root, body });
  vi.stubGlobal("window", window);
  vi.stubGlobal("scrollY", 1219);
  vi.stubGlobal("ResizeObserver", class {
    constructor(private notify: () => void) {}
    observe() { observer = this.notify; }
    disconnect() { observer = undefined; }
  });
  vi.stubGlobal("requestAnimationFrame", (fn: () => void) => {
    queue.set(++sequence, fn);
    return sequence;
  });
  vi.stubGlobal("cancelAnimationFrame", (id: number) => queue.delete(id));
  const paint = () => {
    const frame = Array.from(queue.values());
    queue.clear();
    frame.forEach(fn => fn());
  };
  const read = vi.fn(() => "Laundry");
  const place = vi.fn();
  const prepare = vi.fn();
  const band = vi.fn(() => window.innerWidth < 600 ? "phone" : window.innerWidth < 1024 ? "tablet" : "laptop");
  const grid = {
    current: band,
    subscribe(update: () => void) {
      window.addEventListener("gridchange", update);
      return () => window.removeEventListener("gridchange", update);
    },
  };
  const stop = keepOnRotation(read, place, prepare, [rail], responsive ? grid : undefined);
  const dispatch = (type: string) => window.dispatchEvent(new Event(type));
  const layout = (w: number, h: number) => {
    Object.assign(screen, { width: w, height: h });
    orientation.type = axis(w, h);
    window.innerWidth = root.clientWidth = w;
    window.innerHeight = h;
  };
  const resize = (w: number, h = w === width ? height : width) => {
    layout(w, h);
    dispatch("resize");
  };
  return {
    window, orientation, layout, rail, root, read, place, prepare, stop, resize, dispatch, paint, band,
    settle() { paint(); paint(); },
    reflow() { body.offsetHeight += 90; observer?.(); },
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
  unlock.locked = false;
  unlock.queue.clear();
});

describe("tablet rotation", () => {
  it("never queues the old Home position when a classic scrollbar disappears and returns", () => {
    const p = setup({ width: 1440, height: 900, gutter: 8 });
    unlock.locked = true;
    p.root.style.overflow = "hidden";
    p.root.clientWidth = 1440;
    p.dispatch("resize");
    p.rail.dispatchEvent(new Event("scroll"));
    p.read.mockReturnValue("Translated shelf");
    vi.stubGlobal("scrollY", 3907);
    p.dispatch("scroll");
    p.root.clientWidth = 1432;
    p.root.style.overflow = "";
    unlock.locked = false;
    unlock.queue.forEach(fn => fn());
    p.dispatch("resize");
    p.settle();
    expect(p.prepare).not.toHaveBeenCalled();
    expect(p.place).not.toHaveBeenCalled();
    p.stop?.();
  });

  it("ignores zoom, browser chrome, keyboards and window resizes even across a breakpoint", () => {
    const p = setup();
    for (const [width, height] of [[372, 566], [744, 1133], [744, 1070], [744, 520], [1133, 744]]) {
      // The visible window can even swap its dimensions on a stationary screen.
      p.window.innerWidth = width;
      p.window.innerHeight = height;
      p.root.clientWidth = width;
      p.dispatch("resize");
      p.dispatch("scroll");
      p.rail.dispatchEvent(new Event("scroll"));
      p.settle();
    }
    expect(p.prepare).not.toHaveBeenCalled();
    expect(p.place).not.toHaveBeenCalled();
    p.stop?.();
  });

  it("keeps a narrow split view through a screen turn behind a locked panel", () => {
    const p = setup();
    const { orientation } = p;
    p.window.innerWidth = p.root.clientWidth = 390;
    p.dispatch("resize");
    expect(p.prepare).not.toHaveBeenCalled();
    unlock.locked = true;
    p.root.style.overflow = "hidden";
    p.window.innerHeight = 744;
    orientation.type = "landscape-primary";
    orientation.dispatchEvent(new Event("change"));
    p.dispatch("resize");
    p.dispatch("pointerdown");
    p.settle();
    expect(p.prepare.mock.calls).toEqual([["Laundry"]]);
    expect(p.place).not.toHaveBeenCalled();
    p.root.style.overflow = "";
    unlock.locked = false;
    unlock.queue.forEach(fn => fn());
    p.settle();
    expect(p.place.mock.calls).toEqual([["Laundry"]]);
    p.stop?.();
    orientation.type = "portrait-primary";
    orientation.dispatchEvent(new Event("change"));
    p.settle();
    expect(p.prepare).toHaveBeenCalledTimes(1);
  });

  it("handles older Safari with fixed portrait screen dimensions", () => {
    const p = setup({ width: 390, height: 844, legacy: true });
    p.window.orientation = 90;
    p.dispatch("orientationchange");
    p.dispatch("resize");
    p.settle();
    expect(p.place.mock.calls).toEqual([["Laundry"]]);
    p.stop?.();
  });

  it("keeps the last scroll sample through snap events, reflow and a rapid return", () => {
    const p = setup();
    p.read.mockReturnValue("Kitchen");
    p.rail.dispatchEvent(new Event("scroll"));
    p.read.mockReturnValue("Washroom");
    p.resize(1024);
    p.paint();
    p.resize(1133);
    p.dispatch("scroll");
    p.settle();
    expect(p.place.mock.calls).toEqual([["Kitchen"]]);
    p.rail.dispatchEvent(new Event("scroll"));
    p.reflow();
    p.settle();
    p.resize(744);
    p.settle();
    expect(p.place.mock.calls).toEqual([["Kitchen"], ["Kitchen"], ["Kitchen"]]);
    p.stop?.();
  });

  it("keeps the shelf when the screen starts turning before the orientation label flips", () => {
    const p = setup({ width: 1024, height: 768 });
    p.read.mockReturnValue("Wrong section");
    p.resize(1016, 1004); // Already across the grid breakpoint, still landscape.
    p.rail.dispatchEvent(new Event("scroll"));
    p.resize(786, 1014);
    p.resize(768, 1024);
    p.settle();
    expect(p.place.mock.calls).toEqual([["Laundry"]]);
    p.stop?.();
  });

  it("handles a quick round trip with only the final resize event", () => {
    const p = setup();
    p.layout(1133, 744);
    p.read.mockReturnValue("Wrong section");
    p.rail.dispatchEvent(new Event("scroll"));
    p.resize(744);
    p.settle();
    expect(p.place.mock.calls).toEqual([["Laundry"]]);
    p.stop?.();
  });

  it("corrects late snap drift and releases the rail on a new touch", () => {
    const p = setup();
    p.rail.scrollLeft = 346;
    p.read.mockReturnValue("Kitchen");
    p.rail.dispatchEvent(new Event("scroll"));
    p.resize(1133);
    p.settle();
    p.place.mockClear();
    p.rail.scrollLeft = 692;
    p.read.mockReturnValue("Washroom");
    p.rail.dispatchEvent(new Event("scroll"));
    p.settle();
    expect(p.place.mock.calls).toEqual([["Kitchen"]]);
    p.dispatch("touchstart");
    p.rail.scrollLeft = 0;
    p.rail.dispatchEvent(new Event("scroll"));
    p.settle();
    expect(p.place).toHaveBeenCalledTimes(1);
    p.stop?.();
  });

  it.each(["wheel", "pointerdown", "touchstart", "touchmove", "keydown"])(
    "yields to %s before the second paint or a late layout change", type => {
      const p = setup();
      p.resize(1133);
      p.paint();
      p.dispatch(type);
      p.reflow();
      p.settle();
      expect(p.place).not.toHaveBeenCalled();
      p.resize(744);
      p.settle();
      p.dispatch(type);
      p.reflow();
      p.settle();
      expect(p.place).toHaveBeenCalledTimes(1);
      p.stop?.();
    },
  );

  it("respects input even when the new width precedes the resize event", () => {
    const p = setup();
    p.layout(1133, 744);
    p.dispatch("touchmove");
    p.resize(1133);
    p.settle();
    expect(p.place).not.toHaveBeenCalled();
    p.stop?.();
  });

  it("waits for unlock and never runs an outstanding correction after unmount", () => {
    const p = setup();
    unlock.locked = true;
    p.root.style.overflow = "hidden";
    p.resize(1133);
    p.dispatch("pointerdown");
    p.resize(744);
    p.settle();
    expect(p.place).not.toHaveBeenCalled();
    expect(unlock.queue.size).toBe(1);
    p.root.style.overflow = "";
    unlock.locked = false;
    unlock.queue.forEach(fn => fn());
    p.settle();
    expect(p.place).toHaveBeenCalledTimes(1);
    p.resize(1133);
    p.paint();
    p.stop?.();
    p.settle();
    expect(p.place).toHaveBeenCalledTimes(1);
  });

  it.each([true, false])("keeps a responsive grid across a width change without a turn (touch %s)", touch => {
    const p = setup({ width: 390, height: 844, touch, responsive: true });
    p.window.innerWidth = 599;
    p.dispatch("resize");
    p.settle();
    expect(p.prepare).not.toHaveBeenCalled();
    p.window.innerWidth = 600;
    p.read.mockReturnValue("New row");
    p.dispatch("scroll");
    p.dispatch("resize");
    p.settle();
    expect(p.place.mock.calls).toEqual([["Laundry"]]);
    p.window.innerWidth = 390;
    p.dispatch("resize");
    p.settle();
    expect(p.place.mock.calls).toEqual([["Laundry"], ["Laundry"]]);
    p.stop?.();
  });

  it.each(["wheel", "touchstart", "touchmove"])("ignores a late breakpoint after %s on a turned iPad", type => {
    const p = setup({ width: 768, height: 1024, responsive: true });
    // WebKit has turned, but the cached media query still describes portrait.
    p.band.mockReturnValue("tablet");
    p.layout(1024, 768);
    p.dispatch("orientationchange");
    p.dispatch(type);
    vi.stubGlobal("scrollY", 550);
    p.read.mockReturnValue("Shopper's new row");
    p.dispatch("resize");
    p.dispatch("scroll");
    p.band.mockReturnValue("laptop");
    p.dispatch("gridchange");
    p.settle();
    p.reflow();
    p.settle();
    expect(p.prepare).toHaveBeenCalledTimes(1);
    expect(p.place).not.toHaveBeenCalled();

    // A real width change should restore the new row, even without another turn.
    p.band.mockReturnValue("tablet");
    p.window.innerWidth = 1000;
    p.dispatch("resize");
    p.settle();
    expect(p.place.mock.calls).toEqual([["Shopper's new row"]]);
    p.stop?.();
  });

  it("keeps the last product when the media query changes after resize", () => {
    const p = setup({ width: 390, height: 844, responsive: true });
    p.dispatch("resize");
    p.window.innerWidth = 768;
    p.read.mockReturnValue("New row");
    p.dispatch("gridchange");
    p.settle();
    expect(p.place.mock.calls).toEqual([["Laundry"]]);
    p.stop?.();
    p.window.innerWidth = 390;
    p.dispatch("gridchange");
    p.settle();
    expect(p.prepare).toHaveBeenCalledTimes(1);
  });

  it("ignores non-touch desktop resize", () => {
    const desktop = setup({ touch: false });
    desktop.resize(1440);
    desktop.settle();
    expect(desktop.place).not.toHaveBeenCalled();
  });
});
