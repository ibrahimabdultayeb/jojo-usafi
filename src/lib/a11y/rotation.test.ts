import { afterEach, describe, expect, it, vi } from "vitest";
import { keepOnRotation } from "./rotation";

const unlock = vi.hoisted(() => ({ locked: false, queue: new Set<() => void>() }));
vi.mock("./scroll-lock", () => ({
  afterPageUnlock(action: () => void) {
    if (unlock.locked) unlock.queue.add(action);
    else action();
  },
}));

function setup(touch = true) {
  const window = new EventTarget();
  const rail = new EventTarget() as HTMLElement;
  const root = { clientWidth: 744, style: { overflow: "" } };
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
  const stop = keepOnRotation(read, place, prepare, [rail]);
  const dispatch = (type: string) => window.dispatchEvent(new Event(type));
  const resize = (w: number) => {
    root.clientWidth = w;
    dispatch("resize");
  };
  return {
    rail, root, read, place, prepare, stop, resize, dispatch, paint,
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

  it("handles a quick round trip with only the final resize event", () => {
    const p = setup();
    p.root.clientWidth = 1133;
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
    p.root.clientWidth = 1133;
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

  it("ignores height-only and non-touch desktop resize", () => {
    const p = setup();
    p.resize(744);
    p.settle();
    expect(p.place).not.toHaveBeenCalled();
    p.stop?.();
    const desktop = setup(false);
    desktop.resize(1440);
    desktop.settle();
    expect(desktop.place).not.toHaveBeenCalled();
  });
});
