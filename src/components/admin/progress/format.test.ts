import { describe, expect, it } from "vitest";
import { getDictionary } from "@/lib/i18n";
import { reasonText, plural } from "./format";
import { SAMPLE_NOUNS, sampleReason, type SampleNoun } from "./scorecard-model";

/*
 * "Too few" reasons must read naturally at 0, 1 and many, in English and
 * Kiswahili: "No deliveries yet", "Only 1 delivery", "Only 5 deliveries",
 * never "Only 0" or "rests on only 0".
 */

const en = getDictionary("en"), sw = getDictionary("sw");
const say = (locale: "en" | "sw", noun: SampleNoun, count: number, needed = 30) =>
  reasonText(locale === "en" ? en : sw, { key: "fewSample", values: { noun, count, needed } }, "percent", locale);

describe("Progress badge explanations", () => {
  for (const locale of ["en", "sw"] as const) {
    it(`${locale}: explains the verdict without repeating the badge`, () => {
      const t = getDictionary(locale);
      const { states, reasons, page } = t.adminProgress;
      const pairs = [
        [states.untracked, reasons.notTracked, reasons.notTrackedYet],
        [states.notTrading, reasons.notTrading, reasons.notTradingYet],
        [states.expired, reasons.expired],
        [states.beforeClean, reasons.beforeClean],
        [states.possibleGap, reasons.possibleGap],
        [states.partial, reasons.partialStart, reasons.partialRetention, reasons.partialExcluded],
        [locale === "en" ? "Too early" : "Bado ni mapema", page.firstVerdicts],
      ];
      for (const [badge, ...texts] of pairs) {
        for (const text of texts) expect(text.startsWith(badge), text).toBe(false);
      }
      expect(reasonText(t, { key: "possibleGap", values: {} }, "count", locale)).toBe(
        locale === "en" ? "Not judged until someone checks it." : "Haitolewi uamuzi hadi ikaguliwe.");
    });
  }
});

describe("which sentence a count needs", () => {
  it("is none for 0, one for 1 and many for anything else", () => {
    expect([0, 1, 2, 30].map(plural)).toEqual(["none", "one", "many", "many"]);
  });
});

describe("per-measure 'too few' sentences", () => {
  it("names deliveries for first-time delivery (the plan's example)", () => {
    expect(say("en", "deliveries", 0)).toBe("No deliveries yet. Each week needs at least 30 to judge it.");
    expect(say("en", "deliveries", 1)).toBe("Only 1 delivery. Each week needs at least 30 to judge it.");
    expect(say("en", "deliveries", 5)).toBe("Only 5 deliveries. Each week needs at least 30 to judge it.");
    expect(say("sw", "deliveries", 0)).toBe("Bado hakuna agizo lililotumwa. Kila wiki inahitaji angalau 30 ili kuamua.");
    expect(say("sw", "deliveries", 1)).toBe("Agizo 1 tu lililotumwa. Kila wiki inahitaji angalau 30 ili kuamua.");
    expect(say("sw", "deliveries", 5)).toBe("Maagizo 5 tu yaliyotumwa. Kila wiki inahitaji angalau 30 ili kuamua.");
  });

  it("names payments for revenue, which counts payments rather than orders", () => {
    expect(say("en", "payments", 0, 10)).toBe("No payments yet. At least 10 are needed to judge.");
    expect(say("en", "payments", 1, 10)).toBe("Only 1 payment. At least 10 are needed to judge.");
    expect(say("en", "payments", 4, 10)).toBe("Only 4 payments. At least 10 are needed to judge.");
    expect(say("sw", "payments", 0, 10)).toBe("Bado hakuna malipo. Yanahitajika angalau 10 ili kuamua.");
  });

  it("agrees in number for visits and completed orders in both languages", () => {
    expect([0, 1, 12].map(n => say("en", "visits", n).split(".")[0])).toEqual(["No visits yet", "Only 1 visit", "Only 12 visits"]);
    expect([0, 1, 12].map(n => say("sw", "visits", n).split(".")[0]))
      .toEqual(["Bado hakuna kipindi cha kutembelea", "Kipindi 1 tu cha kutembelea", "Vipindi 12 tu vya kutembelea"]);
    expect([0, 1, 6].map(n => say("sw", "completedOrders", n).split(".")[0]))
      .toEqual(["Bado hakuna agizo lililokamilika", "Agizo 1 tu lililokamilika", "Maagizo 6 tu yaliyokamilika"]);
  });

  for (const locale of ["en", "sw"] as const) {
    it(`${locale}: every measure's sentence fills completely at 0, 1 and many, and never says "only 0"`, () => {
      for (const noun of SAMPLE_NOUNS) {
        const [zero, one, many] = [0, 1, 7].map(n => say(locale, noun, n));
        for (const text of [zero, one, many]) expect(text, `${noun}`).not.toMatch(/\{\w+\}/);
        expect(zero, `${noun} at 0`).not.toMatch(/\b0\b/);
        expect(one, `${noun} at 1`).toMatch(/\b1\b/);
        expect(many, `${noun} at 7`).toMatch(/\b7\b/);
      }
    });
  }
});

describe("choosing the per-measure sentence", () => {
  it("only replaces S1's reasons about sample size, and only when the measure names its sample", () => {
    expect(sampleReason("tooFewBaseNone", { count: 0, needed: 30 }, "deliveries"))
      .toEqual({ key: "fewSample", values: { count: 0, needed: 30, noun: "deliveries" } });
    expect(sampleReason("tooFewOrdersOne", { count: 1, needed: 10 }, "payments").key).toBe("fewSample");
    // A count measure ("None so far") and a measure with no sample noun keep S1's sentence.
    expect(sampleReason("tooFewCountNone", { count: 0, needed: 10 }, "deliveries").key).toBe("tooFewCountNone");
    expect(sampleReason("tooFewOrdersNone", { count: 0, needed: 10 }).key).toBe("tooFewOrdersNone");
    expect(sampleReason("tooFewEvents", { count: 2, needed: 5 }, "visits").key).toBe("tooFewEvents");
  });
});
