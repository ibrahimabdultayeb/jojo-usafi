import { describe, expect, it } from "vitest";
import { isAutomatedAgent, isAutomatedBrowser } from "./automation";
import {
  STAFF_DEVICE_KEY, isStaffDevice, markStaffDevice, readCounting, setCounting, unmarkStaffDevice,
} from "./staff-device";

function store(initial?: string) {
  const values = new Map<string, string>(initial === undefined ? [] : [[STAFF_DEVICE_KEY, initial]]);
  return {
    values,
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
    removeItem: (key: string) => { values.delete(key); },
  };
}
const refusing = {
  getItem: () => { throw new Error("SecurityError"); },
  setItem: () => { throw new Error("QuotaExceededError"); },
  removeItem: () => { throw new Error("SecurityError"); },
};

describe("staff device flag (analytics S0a)", () => {
  it("marks an unknown browser once, and stores only a yes/no", () => {
    const device = store();
    expect(isStaffDevice(device)).toBe(false);
    expect(markStaffDevice(device)).toBe(true);
    expect([...device.values]).toEqual([[STAFF_DEVICE_KEY, "1"]]);
    expect(isStaffDevice(device)).toBe(true);
    expect(markStaffDevice(device)).toBe(false);
  });

  it("never overrides a deliberate 'Counted' choice", () => {
    const device = store("0");
    expect(markStaffDevice(device)).toBe(false);
    expect(readCounting(device)).toBe("count");
    unmarkStaffDevice(device);
    expect(readCounting(device)).toBe("count");
  });

  it("takes back the mark after a failed sign-in", () => {
    const device = store();
    markStaffDevice(device);
    unmarkStaffDevice(device);
    expect(device.values.size).toBe(0);
  });

  it("repairs an unknown stored value and switches both ways", () => {
    const device = store("yes");
    expect(readCounting(device)).toBeNull();
    expect(markStaffDevice(device)).toBe(true);
    expect(setCounting("count", device)).toBe(true);
    expect(isStaffDevice(device)).toBe(false);
    expect(setCounting("skip", device)).toBe(true);
    expect(isStaffDevice(device)).toBe(true);
  });

  it("treats refused or missing storage as a counted browser without throwing", () => {
    for (const device of [refusing, null]) {
      expect(isStaffDevice(device)).toBe(false);
      expect(readCounting(device)).toBeNull();
      expect(markStaffDevice(device)).toBe(false);
      expect(setCounting("skip", device)).toBe(false);
      expect(() => unmarkStaffDevice(device)).not.toThrow();
    }
  });
});

describe("automated browsers (analytics S0a)", () => {
  it("recognises webdriver-driven browsers only", () => {
    expect(isAutomatedBrowser({ webdriver: true })).toBe(true);
    expect(isAutomatedBrowser({ webdriver: false })).toBe(false);
    expect(isAutomatedBrowser({})).toBe(false);
    expect(isAutomatedBrowser(undefined)).toBe(false);
  });

  it("names obvious headless browsers and crawlers, not phones", () => {
    expect(isAutomatedAgent("Mozilla/5.0 HeadlessChrome/131.0.0.0 Safari/537.36")).toBe(true);
    expect(isAutomatedAgent("Mozilla/5.0 (compatible; Googlebot/2.1)")).toBe(true);
    expect(isAutomatedAgent("PhantomJS/2.1.1")).toBe(true);
    for (const agent of [null, "", "Mozilla/5.0 (Linux; Android 10; CUBOT_X30) Chrome/120.0.0.0 Mobile Safari/537.36",
      "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1"]) {
      expect(isAutomatedAgent(agent)).toBe(false);
    }
  });
});
