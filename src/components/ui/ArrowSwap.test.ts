import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { bindTileArrow } from "./category-arrow";

const cleanups: (() => void)[] = [];
let reduced = false;
let preference = false;

function card() {
  const attrs = new Set<string>();
  const animation = { playbackRate: 1, playState: "finished" };
  function target() {
    return Object.assign(new EventTarget(), {
      setAttribute: (name: string) => attrs.add(name),
      removeAttribute: (name: string) => attrs.delete(name),
    });
  }
  const tile = Object.assign(target(), { matches: () => true });
  const arrow = Object.assign(target(), {
    closest: () => tile,
    getClientRects: () => [{}],
    getAnimations: () => [animation],
  });
  const cleanup = bindTileArrow(arrow as unknown as HTMLSpanElement)!;
  cleanups.push(cleanup);
  return {
    send: (type: string, pointerType = "mouse") => tile.dispatchEvent(
      Object.assign(new Event(type, { cancelable: true }), { pointerType, buttons: 0 }),
    ),
    cancel: () => arrow.dispatchEvent(new Event("animationcancel")),
    end: () => arrow.dispatchEvent(new Event("animationend")),
    playing: () => attrs.has("data-playing"),
    border: () => attrs.has("data-category-active"),
    animation, cleanup,
  };
}

beforeEach(() => {
  vi.useFakeTimers();
  reduced = preference = false;
  vi.stubGlobal("window", globalThis);
  vi.stubGlobal("document", { documentElement: { hasAttribute: () => reduced } });
  vi.stubGlobal("matchMedia", () => ({ matches: preference }));
});
afterEach(() => {
  cleanups.splice(0).forEach(cleanup => cleanup());
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("category tile arrow ownership", () => {
  it("waits for the pointer to settle anywhere, then plays once for this visit", () => {
    const tile = card();
    tile.send("pointerenter");
    vi.advanceTimersByTime(60);
    tile.send("pointermove");
    vi.advanceTimersByTime(79);
    expect(tile.playing()).toBe(false);
    expect(tile.border()).toBe(false);
    vi.advanceTimersByTime(1);
    expect(tile.playing()).toBe(true);
    expect(tile.border()).toBe(true);
    tile.end();
    tile.send("pointermove");
    vi.advanceTimersByTime(200);
    expect(tile.playing()).toBe(false);
    tile.send("pointerleave");
    expect(tile.border()).toBe(false);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("cancels the old arrow, border and pending entries across different grids", () => {
    const [a, b, c] = [card(), card(), card()];
    a.send("pointerenter");
    vi.advanceTimersByTime(100);
    expect(a.playing()).toBe(true);
    for (const tile of [b, c, b, c]) {
      tile.send("pointerenter");
      vi.advanceTimersByTime(40);
      expect([a, b, c].some(t => t.playing() || t.border())).toBe(false);
    }
    vi.advanceTimersByTime(50);
    expect([a, b, c].filter(t => t.playing())).toEqual([c]);
    c.send("pointerleave");
    expect(c.animation.playbackRate).toBeGreaterThan(1);
    a.send("pointerenter");
    expect(c.playing()).toBe(false);
    vi.advanceTimersByTime(90);
    c.end();
    expect(a.playing()).toBe(true);
  });

  it("ignores stale cancellation when focus has already returned", () => {
    const a = card(), b = card();
    a.send("focus");
    b.send("focus");
    a.send("focus");
    a.animation.playState = "running";
    a.cancel();
    expect(a.playing()).toBe(true);
    a.animation.playState = "finished";
    a.end();
    expect(a.playing()).toBe(false);
  });

  it("lets keyboard focus take over from the pointer and releases on blur", () => {
    const a = card(), b = card();
    a.send("pointerenter");
    b.send("focus");
    b.send("pointerleave");
    vi.advanceTimersByTime(100);
    expect(a.playing()).toBe(false);
    expect(b.playing()).toBe(true);
    b.send("blur");
    expect(b.playing() || b.border()).toBe(false);
  });

  it("marks a completed tap synchronously for search without preventing navigation", () => {
    const tile = card();
    tile.send("pointerenter", "touch");
    tile.send("pointerdown", "touch");
    tile.send("focus");
    vi.advanceTimersByTime(200);
    expect(tile.playing()).toBe(false);
    expect(tile.send("click", "touch")).toBe(true);
    expect(tile.playing()).toBe(true);
    expect(tile.border()).toBe(false);
    tile.end();
    tile.send("click");
    expect(tile.playing()).toBe(false);
    tile.send("pointerdown", "touch");
    tile.send("pointercancel", "touch");
    tile.send("click");
    expect(tile.playing()).toBe(false);
  });

  it("removes pending and running work when either panel unmounts", () => {
    const a = card(), b = card();
    a.send("pointerenter");
    a.cleanup();
    a.send("pointerenter");
    vi.advanceTimersByTime(100);
    expect(a.playing()).toBe(false);
    b.send("focus");
    b.cleanup();
    expect(b.playing() || b.border()).toBe(false);
  });

  it.each(["site", "OS"])("respects the %s reduced motion setting", setting => {
    reduced = setting === "site";
    preference = setting === "OS";
    const tile = card();
    tile.send("pointerenter");
    vi.advanceTimersByTime(100);
    expect(tile.playing() || tile.border()).toBe(false);
    tile.send("focus");
    expect(tile.playing() || tile.border()).toBe(false);
    tile.send("pointerdown", "touch");
    expect(tile.send("click", "touch")).toBe(true);
    expect(tile.playing()).toBe(false);
  });
});
