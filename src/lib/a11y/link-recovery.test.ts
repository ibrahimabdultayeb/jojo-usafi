import { runInNewContext } from "node:vm";
import { describe, expect, it, vi } from "vitest";
import { linkRecoveryScript } from "./link-recovery";

const from = "https://shop.test/cart?item=1";
const checkout = "https://shop.test/checkout";

// Run the exact inline payload. Browsers supply isTrusted in the integration test.
function storefront(navigation = true) {
  const events = new EventTarget();
  const transitions = new EventTarget();
  const clicks: ((event: object) => void)[] = [];
  const timers: (() => void)[] = [];
  const location = { href: from, origin: new URL(from).origin, assign: vi.fn(), replace: vi.fn() };
  const history = { state: {} as { jojoPanel?: { url: string } } };
  const document = { hidden: false };
  const window = {
    navigation: navigation ? transitions : undefined,
    addEventListener(name: string, fn: (e: Event) => void, options?: AddEventListenerOptions) {
      if (name === "click") clicks.push(fn as (event: object) => void);
      else events.addEventListener(name, fn, options);
    },
  };
  const install = () => runInNewContext(linkRecoveryScript, {
    window, history, location, document, URL, AbortController,
    setTimeout(fn: () => void) { timers.push(fn); },
  });
  install();
  function click(href = checkout, props = {}, attributes: string[] = []) {
    const target = {
      closest(selector: string) {
        if (!selector.startsWith("a[href]") || attributes.some(a => selector.includes(":not([" + a + "])"))) return null;
        return { href };
      },
    };
    const event = { target, defaultPrevented: false, isTrusted: true, button: 0, ...props };
    clicks.forEach(fn => fn(event));
    return event;
  }
  return {
    install, click, location, document, history, clicks, timers,
    finish() { timers.splice(0).forEach(fn => fn()); },
    signal(type: string) { events.dispatchEvent(new Event(type)); },
    navigate(url: string, sameDocument: boolean) {
      transitions.dispatchEvent(Object.assign(new Event("navigate"), { destination: { url, sameDocument } }));
    },
    untouched() {
      expect(location.assign).not.toHaveBeenCalled();
      expect(location.replace).not.toHaveBeenCalled();
    },
  };
}

describe("early storefront link recovery", () => {
  it.each([checkout, "https://shop.test/sw/shop?q=soap#results", "https://shop.test/cart?item=2"])(
    "follows an unclaimed primary click once after dispatch for %s", href => {
      const s = storefront();
      s.install();
      expect(s.clicks).toHaveLength(1);
      const e = s.click(href);
      expect(e.defaultPrevented).toBe(false);
      s.untouched();
      s.finish();
      expect(s.location.assign).toHaveBeenCalledExactlyOnceWith(href);
      expect(s.location.replace).not.toHaveBeenCalled();
    });

  it.each([
    { isTrusted: false }, { button: 1 }, { button: 2 }, { metaKey: true }, { ctrlKey: true },
    { altKey: true }, { shiftKey: true }, { target: null }, { defaultPrevented: true },
  ])("leaves ineligible clicks alone (%j)", props => {
    const s = storefront();
    s.click(checkout, props);
    expect(s.timers).toHaveLength(0);
    s.untouched();
  });

  it.each(["target", "download"])("leaves links with %s alone", attr => {
    const s = storefront();
    s.click(checkout, {}, [attr]);
    s.finish();
    s.untouched();
  });

  it.each([
    from, from + "#details", "https://elsewhere.test/", "http://shop.test/checkout",
    "https://shop.test:444", "tel:+000", "mailto:a@example.test", "https://wa.me/000",
    "whatsapp://send", "javascript:void(0)", "blob:https://shop.test/id", "invalid",
  ])("ignores %s", href => {
    const s = storefront();
    s.click(href);
    s.finish();
    s.untouched();
  });

  it("respects a later listener's cancellation", () => {
    const s = storefront();
    s.click().defaultPrevented = true;
    s.finish();
    s.untouched();
  });

  it.each(["beforeunload", "pagehide", "popstate"])("stands down on %s even without Navigation API", type => {
    const s = storefront(false);
    s.click();
    s.signal(type);
    s.finish();
    s.untouched();
  });

  it("leaves a pending document request alone while the old address is still visible", () => {
    const s = storefront();
    s.click();
    s.navigate(checkout, false);
    s.finish();
    s.untouched();
  });

  it("ignores same-URL hydration bookkeeping", () => {
    const s = storefront();
    s.click();
    s.navigate(from, true);
    s.finish();
    expect(s.location.assign).toHaveBeenCalledExactlyOnceWith(checkout);
  });

  it("abandons a hidden or changed page", () => {
    const s = storefront();
    s.click();
    s.document.hidden = true;
    s.finish();
    s.document.hidden = false;
    s.click();
    s.location.href += "#step";
    s.finish();
    s.untouched();
  });

  it("replaces only the matching temporary panel step", () => {
    const s = storefront();
    s.history.state.jojoPanel = { url: from };
    s.click();
    s.finish();
    expect(s.location.replace).toHaveBeenCalledExactlyOnceWith(checkout);
    expect(s.location.assign).not.toHaveBeenCalled();
    s.history.state.jojoPanel.url = checkout;
    s.click();
    s.finish();
    expect(s.location.assign).toHaveBeenCalledExactlyOnceWith(checkout);
  });

  it("coalesces taps and abandons an earlier click when another handler takes over", () => {
    const s = storefront();
    s.click();
    s.click(checkout, { defaultPrevented: true });
    s.finish();
    s.untouched();
    s.click();
    s.click();
    s.finish();
    expect(s.location.assign).toHaveBeenCalledExactlyOnceWith(checkout);
  });

  it("does not throw on a detached target or a denied navigation", () => {
    const s = storefront();
    const fail = () => { throw new Error("blocked"); };
    expect(() => s.click(checkout, { target: { closest: fail } })).not.toThrow();
    s.location.assign.mockImplementation(fail);
    s.click();
    expect(() => s.finish()).not.toThrow();
    expect(s.location.assign).toHaveBeenCalledTimes(1);
  });
});
